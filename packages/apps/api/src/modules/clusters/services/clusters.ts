import Agent from '@/modules/agents/models/Agent';
import Cluster from '@/modules/clusters/models/Cluster';
import Pipeline from '@/modules/pipelines/models/Pipeline';
import { runnerHub } from '@/modules/clusters/services/runner-hub';
import Workspace from '@/modules/workspaces/models/Workspace';
import { findOrThrow } from '@pollium/readable/database/queries';
import { Activity, ClusterStatus, Cluster as ClusterView, RenameClusterInput, Workload } from '@science/contracts/clusters/domain';
import { ClusterErrors } from '@science/contracts/clusters/errors';
import { In } from 'typeorm';

const BUSY_LOAD = 0.8;
const MAX_NAME_CHARS = 120;
const STALE_MS = 45_000;

export const statusOf = (cluster: Cluster, now: number): ClusterStatus => {
    if(!cluster.isConnected || now - cluster.lastSeenAt.getTime() > STALE_MS) return 'offline';

    return cluster.load >= BUSY_LOAD ? 'busy' : 'online';
};

interface Hosted{
    workspaces: Workspace[];
    pipelines: Map<string, Pipeline>;
    agents: Agent[];
}

const activityOf = (agents: Agent[], pipelineId: string): Activity | null => {
    const busy = agents
        .filter((agent) => agent.pipelineId === pipelineId && agent.status === 'working' && agent.role !== 'orchestrator')
        .toSorted((left, right) => right.updatedAt.getTime() - left.updatedAt.getTime())[0];

    return busy === undefined ? null : { agent: busy.name, task: busy.task };
};

const workloadOf = (workspace: Workspace, { pipelines, agents }: Hosted): Workload[] => {
    const pipeline = pipelines.get(workspace.pipelineId);
    if(pipeline === undefined) return [];

    return [{
        workspaceId: workspace.id,
        pipelineId: pipeline.id,
        title: pipeline.title,
        kind: pipeline.kind,
        stage: pipeline.stage === 'complete' ? null : pipeline.stage,
        status: pipeline.status,
        cpuLimit: workspace.cpuLimit,
        memoryGb: workspace.memoryGb,
        memoryUsedGb: workspace.memoryUsedGb,
        activity: activityOf(agents, pipeline.id),
        startedAt: workspace.createdAt.toISOString()
    }];
};

const hostedOf = async (workspaces: Workspace[]): Promise<Hosted> => {
    const pipelineIds = [...new Set(workspaces.map((workspace) => workspace.pipelineId))];
    if(pipelineIds.length === 0) return { workspaces, pipelines: new Map(), agents: [] };
    const pipelines = await Pipeline.findBy({ id: In(pipelineIds) });
    const agents = await Agent.findBy({ pipelineId: In(pipelineIds), status: 'working' });

    return { workspaces, pipelines: new Map(pipelines.map((pipeline) => [pipeline.id, pipeline])), agents };
};

const viewOf = (cluster: Cluster, hosted: Hosted, now: number): ClusterView => ({
    id: cluster.id,
    name: cluster.name,
    host: cluster.host,
    os: cluster.os,
    osVersion: cluster.osVersion,
    status: statusOf(cluster, now),
    cores: cluster.cores,
    memoryGb: cluster.memoryGb,
    diskGb: cluster.diskGb,
    gpus: cluster.gpus,
    runtime: cluster.runtime,
    load: cluster.load,
    memoryUsedGb: cluster.memoryUsedGb,
    swapGb: cluster.swapGb,
    swapUsedGb: cluster.swapUsedGb,
    diskUsedGb: cluster.diskUsedGb,
    workloads: hosted.workspaces.filter((workspace) => workspace.clusterId === cluster.id).flatMap((workspace) => workloadOf(workspace, hosted)),
    connectedAt: cluster.connectedAt.toISOString(),
    lastSeenAt: cluster.lastSeenAt.toISOString()
});

export default class ClusterService{
    async list(labId: string): Promise<ClusterView[]>{
        const clusters = await Cluster.find({ where: { labId }, order: { createdAt: 'ASC', id: 'ASC' } });
        const workspaces = await Workspace.find({ where: { labId }, order: { createdAt: 'ASC' } });
        const hosted = await hostedOf(workspaces);
        const now = Date.now();

        return clusters.map((cluster) => viewOf(cluster, hosted, now));
    }

    async read(labId: string, id: string): Promise<ClusterView>{
        const cluster = await findOrThrow(Cluster, { id, labId }, ClusterErrors.NotFound);
        const workspaces = await Workspace.find({ where: { clusterId: id }, order: { createdAt: 'ASC' } });

        return viewOf(cluster, await hostedOf(workspaces), Date.now());
    }

    async rename(labId: string, id: string, input: RenameClusterInput): Promise<ClusterView>{
        const name = input.name.trim();
        if(name === '' || name.length > MAX_NAME_CHARS) throw ClusterErrors.InvalidName();
        const cluster = await findOrThrow(Cluster, { id, labId }, ClusterErrors.NotFound);
        cluster.name = name;
        await cluster.save();

        return this.read(labId, id);
    }

    async remove(labId: string, id: string): Promise<void>{
        const cluster = await findOrThrow(Cluster, { id, labId }, ClusterErrors.NotFound);
        if(await Workspace.existsBy({ clusterId: id })) throw ClusterErrors.InUse();
        await cluster.remove();
        runnerHub.release(id);
    }
}
