import AgentModel from '@/modules/agents/models/Agent';
import AgentService from '@/modules/agents/services/agents';
import Cluster from '@/modules/clusters/models/Cluster';
import { runnerHub } from '@/modules/clusters/services/runner-hub';
import AgentLoop from '@/modules/fleet/models/AgentLoop';
import FleetRun from '@/modules/fleet/models/FleetRun';
import PendingRemoval from '@/modules/fleet/models/PendingRemoval';
import { reasonOf } from '@/modules/fleet/services/failures';
import { pendingOf, removeWorkspace, sendRemovals } from '@/modules/fleet/services/removals';
import { runOf } from '@/modules/fleet/services/runs';
import { PROCESS, moveSoon, startSoon } from '@/modules/fleet/services/schedule';
import { workspaceLimitsOf } from '@/modules/fleet/services/shares';
import PipelineModel from '@/modules/pipelines/models/Pipeline';
import { ownedPipeline, pipelineModel } from '@/modules/pipelines/services/owned';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { present } from '@/modules/pipelines/services/present';
import Workspace from '@/modules/workspaces/models/Workspace';
import { RuntimeError } from '@pollium/readable-contracts/errors';
import { parseId } from '@pollium/readable/http/params';
import { RESEARCHER } from '@science/contracts/agents/domain';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { PipelineErrors } from '@science/contracts/pipelines/errors';
import { ARCHIVE_CHUNK_BYTES, WorkspaceTarget } from '@science/contracts/runner/domain';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { IsNull, Not } from 'typeorm';

const COPY_LANES = 12;
const SETTLED = new Set(['paused', 'done']);
const IDLE_POLL_MS = 1_000;
const IDLE_LIMIT_MS = 300_000;

const agents = new AgentService();
const pipelines = new PipelineService();

const untilIdle = async (pipelineId: string) => {
    const deadline = Date.now() + IDLE_LIMIT_MS;
    while(await AgentLoop.existsBy({ pipelineId, state: 'thinking' })){
        if(Date.now() > deadline) throw PipelineErrors.Busy();
        await new Promise((done) => setTimeout(done, IDLE_POLL_MS));
    }
};

const destinationOf = async (labId: string, clusterId: string): Promise<Cluster> => {
    const destination = await Cluster.findOneBy({ id: clusterId, labId });
    if(destination === null) throw PipelineErrors.UnknownCluster();
    if(!runnerHub.isConnected(destination.id)) throw PipelineErrors.ClusterOffline();

    return destination;
};

const relocate = async (model: PipelineModel, destination: Cluster): Promise<Pipeline> => {
    const run = await runOf(model.id);
    if(run?.state === 'provisioning') throw PipelineErrors.Busy();
    await removeWorkspace(model.id);
    const pipeline = await pipelines.setCluster(model.id, destination.id);
    if(run?.state === 'starting') await startSoon(model.id);

    return pipeline;
};

const begin = async (model: PipelineModel, destination: Cluster): Promise<Pipeline> => {
    const run = await runOf(model.id);
    if(run === null) throw PipelineErrors.Busy();
    const isSettled = SETTLED.has(model.status);
    const { affected } = await FleetRun.update({ id: run.id, state: 'running' }, { state: 'moving', claimedBy: null, resumesAfterMove: !isSettled });
    if(affected !== 1) throw PipelineErrors.Busy();
    if(!isSettled) await pipelines.pause(model.labId, model.id);
    const pipeline = await pipelines.setMoving(model.id, destination.id);
    await moveSoon(model.id);

    return pipeline;
};

export const requestMove = async (labId: string, pipelineId: string, clusterId: string): Promise<Pipeline> => {
    const model = await ownedPipeline(labId, pipelineId);
    if(model.movingTo !== null) throw PipelineErrors.Moving();
    const destination = await destinationOf(labId, parseId(clusterId));
    if(model.clusterId === destination.id) return present(model);

    return model.workspaceId === null ? relocate(model, destination) : begin(model, destination);
};

const dropArchive = (clusterId: string, archive: string) => runnerHub.call(clusterId, { type: 'archive.drop', archive });

const copyArchive = async (from: string, to: string, archive: string, size: number) => {
    const offsets = Array.from({ length: Math.ceil(size / ARCHIVE_CHUNK_BYTES) }, (_, index) => index * ARCHIVE_CHUNK_BYTES);
    let next = 0;
    let isStopped = false;
    const lane = async () => {
        try{
            while(!isStopped && next < offsets.length){
                const offset = offsets[next++];
                const { bytes } = await runnerHub.call(from, { type: 'archive.pull', archive, offset });
                if(bytes.length === 0) throw RunnerErrors.ArchiveCorrupt();
                await runnerHub.call(to, { type: 'archive.push', archive, offset, bytes });
            }
        }catch(error: unknown){
            isStopped = true;
            throw error;
        }
    };
    const settled = await Promise.allSettled(Array.from({ length: Math.min(COPY_LANES, offsets.length) }, lane));
    const failed = settled.find((entry): entry is PromiseRejectedResult => entry.status === 'rejected');
    if(failed !== undefined) throw failed.reason;
};

const transfer = async (workspace: Workspace, destination: Cluster) => {
    const target: WorkspaceTarget = { workspaceId: workspace.id, directory: workspace.path };
    const { clusterId: sourceId, image } = workspace;
    const archive = `move-${workspace.id}`;
    try{
        await dropArchive(destination.id, archive);
        await runnerHub.call(sourceId, { type: 'workspace.stop', ...target });
        const packed = await runnerHub.call(sourceId, { type: 'workspace.pack', ...target, image, archive });
        await copyArchive(sourceId, destination.id, archive, packed.size);
        await runnerHub.call(destination.id, { type: 'workspace.unpack', ...target, image, archive, ...packed });
        await runnerHub.call(destination.id, { type: 'workspace.start', ...target, image, ...workspaceLimitsOf(destination) });
    }finally{
        await Promise.allSettled([dropArchive(sourceId, archive), dropArchive(destination.id, archive)]);
    }
};

const release = async (run: FleetRun, pipeline: PipelineModel) => {
    await FleetRun.update({ id: run.id }, { state: 'running', claimedBy: null, resumesAfterMove: false });
    if(run.resumesAfterMove) await pipelines.resume(pipeline.labId, pipeline.id);
};

const commit = async (run: FleetRun, pipeline: PipelineModel, workspace: Workspace, destination: Cluster) => {
    const leftBehind = await pendingOf(workspace);
    await Workspace.update({ id: workspace.id }, { clusterId: destination.id, ...workspaceLimitsOf(destination) });
    await pipelines.setCluster(pipeline.id, destination.id);
    await release(run, pipeline);
    if(leftBehind !== null) await sendRemovals(leftBehind.clusterId);
};

const abandon = async (run: FleetRun, pipeline: PipelineModel, workspace: Workspace, destination: Cluster, error: unknown) => {
    await pipelines.setMoving(pipeline.id, null);
    await release(run, pipeline);
    const [orchestrator, source] = await Promise.all([AgentModel.findOneByOrFail({ pipelineId: pipeline.id, role: 'orchestrator' }), Cluster.findOneByOrFail({ id: workspace.clusterId })]);
    const reason = error instanceof RuntimeError ? reasonOf(error) : 'something failed that the api log describes';
    await agents.post(pipeline.id, { fromId: orchestrator.id, toId: RESEARCHER, kind: 'note', body: `The move to ${destination.name} did not finish, because ${reason}. The workspace stays on ${source.name}${run.resumesAfterMove ? ', and the pipeline carries on there' : ', paused, exactly as it was'}.` });
    await PendingRemoval.create({ clusterId: destination.id, workspaceId: workspace.id, directory: workspace.path, image: workspace.image }).save();
    await sendRemovals(destination.id);
};

export const move = async (pipelineId: string) => {
    const run = await FleetRun.findOneBy({ pipelineId, state: 'moving' });
    if(run === null) return;
    const { affected } = await FleetRun.update({ id: run.id, state: 'moving', claimedBy: IsNull() }, { claimedBy: PROCESS });
    if(affected !== 1) return;
    const pipeline = await pipelineModel(pipelineId);
    if(pipeline.movingTo === null){
        await FleetRun.update({ id: run.id }, { state: 'running', claimedBy: null, resumesAfterMove: false });

        return;
    }
    const workspace = await Workspace.findOneByOrFail({ pipelineId });
    const destination = await Cluster.findOneByOrFail({ id: pipeline.movingTo });
    try{
        await untilIdle(pipelineId);
        await transfer(workspace, destination);
    }catch(error: unknown){
        await abandon(run, pipeline, workspace, destination, error);
        throw error;
    }
    await commit(run, pipeline, workspace, destination);
};

export const resumeMoves = async () => {
    await FleetRun.update({ state: 'moving', claimedBy: Not(PROCESS) }, { claimedBy: null });
    for(const run of await FleetRun.findBy({ state: 'moving', claimedBy: IsNull() })) await moveSoon(run.pipelineId);
};
