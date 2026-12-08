import AgentMessage from '@/modules/agents/models/AgentMessage';
import AgentService from '@/modules/agents/services/agents';
import Cluster from '@/modules/clusters/models/Cluster';
import { clusterOf, fakeRunner, runnerUrl } from '@/modules/clusters/tests/support';
import AgentLoop from '@/modules/fleet/models/AgentLoop';
import FleetRun from '@/modules/fleet/models/FleetRun';
import PendingRemoval from '@/modules/fleet/models/PendingRemoval';
import { resumeMoves } from '@/modules/fleet/services/moves';
import { connectRunner, jobsRunner, machineOf, scriptedGateway, startPipeline, workspaceFiles } from '@/modules/fleet/tests/support';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { Signed, aLab } from '@/modules/pipelines/tests/fixtures';
import Terminal from '@/modules/terminals/models/Terminal';
import Workspace from '@/modules/workspaces/models/Workspace';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { expectError, request } from '@pollium/readable/testing/request';
import { binary } from '@pollium/readable-contracts/gateway';
import { RESEARCHER } from '@science/contracts/agents/domain';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { ARCHIVE_CHUNK_BYTES, ArchiveRange, ArchiveTarget, UnpackJob, WorkspaceSpec } from '@science/contracts/runner/domain';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { useApp } from '@tests/app';
import typia from 'typia';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const SECOND = 'scr_second-machine';
const PAYLOAD = new Uint8Array(ARCHIVE_CHUNK_BYTES * 5 + 1_000).map((_, index) => index % 251);
const PULL_MS = 15;
const SHA256 = 'a'.repeat(64);

const assertRange = typia.createAssert<ArchiveRange>();
const assertArchive = typia.createAssert<ArchiveTarget>();
const assertUnpack = typia.createAssert<UnpackJob>();
const assertSpec = typia.createAssert<WorkspaceSpec>();

const machine = (options: { corrupt?: boolean } = {}) => {
    const { removed, answers } = workspaceFiles();
    const calls: string[] = [];
    const held = new Map<string, Map<number, Buffer>>();
    const lanes = { open: 0, peak: 0 };
    const unpacked: UnpackJob[] = [];
    const started: WorkspaceSpec[] = [];
    Object.assign(answers, {
        'workspace.start': (data: unknown) => {
            started.push(assertSpec(data));

            return { name: 'science-fleet-test', state: 'running' };
        },
        'workspace.stop': () => {
            calls.push('stop');

            return { name: 'science-fleet-test', state: 'stopped' };
        },
        'workspace.pack': () => {
            calls.push('pack');

            return { size: PAYLOAD.length, sha256: SHA256 };
        },
        'archive.pull': async (data: unknown) => {
            const { offset } = assertRange(data);
            lanes.open += 1;
            lanes.peak = Math.max(lanes.peak, lanes.open);
            await new Promise((done) => setTimeout(done, PULL_MS));
            lanes.open -= 1;

            return binary({}, PAYLOAD.subarray(offset, offset + ARCHIVE_CHUNK_BYTES));
        },
        'archive.push': (data: unknown, bytes?: Uint8Array) => {
            const { archive, offset } = assertRange(data);
            held.set(archive, (held.get(archive) ?? new Map()).set(offset, Buffer.from(bytes ?? new Uint8Array())));

            return { size: offset + (bytes?.length ?? 0) };
        },
        'workspace.unpack': (data: unknown) => {
            if(options.corrupt === true) throw RunnerErrors.ArchiveCorrupt();
            const job = assertUnpack(data);
            unpacked.push(job);

            return { archive: job.archive };
        },
        'archive.drop': (data: unknown) => {
            calls.push('drop');

            return assertArchive(data);
        }
    });

    return { removed, answers, calls, held, lanes, unpacked, started };
};

describe('moving a pipeline to another cluster', () => {
    const ctx = useApp();
    const runners: GatewayClient[] = [];
    const pipelines = new PipelineService();
    let url = '';
    let ada: Signed;
    let grace: Signed;

    beforeAll(async () => {
        url = await runnerUrl(ctx.app);
    });

    beforeEach(async () => {
        ada = await aLab('ada@lab.test');
        grace = await aLab('grace@lab.test');
    });

    afterEach(() => {
        for(const runner of runners.splice(0)) runner.close();
        vi.unstubAllGlobals();
    });

    const setup = async (options: { source?: boolean; corrupt?: boolean } = {}) => {
        scriptedGateway({ 'Orchestrator': [{ text: 'Planning.' }] });
        const from = machine();
        const to = machine({ corrupt: options.corrupt });
        const first = await machineOf(ada.labId);
        const second = await clusterOf(ada.labId, SECOND);
        if(options.source !== false) runners.push(await connectRunner(url, from.answers));
        runners.push(await fakeRunner(url, SECOND, to.answers));
        const drain = jobsRunner();
        const pipeline = await startPipeline(ada.labId, first, {});
        const failures = await drain();

        return { from, to, first: first.cluster, second, pipeline, failures, drain };
    };

    const ask = (pipelineId: string, clusterId: string, as: string = ada.researcherId) => request(ctx.app, pipelineRoutes.move, { as, params: { id: pipelineId }, body: { clusterId } });

    it('copies a paused pipeline\'s workspace to the other machine, switches to it and clears the old one', async () => {
        const { from, to, first, second, pipeline, failures, drain } = await setup();
        await Cluster.update({ id: second.id }, { cores: 160, memoryGb: 188 });
        await pipelines.pause(ada.labId, pipeline.id);
        const before = await Workspace.findOneByOrFail({ pipelineId: pipeline.id });
        const asked = await ask(pipeline.id, second.id);

        expect(failures).toEqual([]);
        expect(asked.data()).toMatchObject({ clusterId: first.id, movingTo: second.id, status: 'paused' });
        expect((await FleetRun.findOneByOrFail({ pipelineId: pipeline.id })).state).toBe('moving');
        expect(await drain()).toEqual([]);

        const after = await Workspace.findOneByOrFail({ pipelineId: pipeline.id });
        expect(await pipelines.read(ada.labId, pipeline.id)).toMatchObject({ clusterId: second.id, movingTo: null, status: 'paused' });
        expect(after).toMatchObject({ clusterId: second.id, cpuLimit: 16, memoryGb: 32 });
        expect((await FleetRun.findOneByOrFail({ pipelineId: pipeline.id })).state).toBe('running');
        expect(from.calls).toEqual(['stop', 'pack', 'drop']);
        expect(to.calls).toEqual(['drop', 'drop']);
        expect([...to.held.values()].map((parts) => Buffer.compare(Buffer.concat([...parts].sort(([left], [right]) => left - right).map(([, bytes]) => bytes)), PAYLOAD))).toEqual([0]);
        expect(from.lanes.peak).toBeGreaterThan(1);
        expect(to.unpacked).toEqual([expect.objectContaining({ workspaceId: before.id, directory: before.path, size: PAYLOAD.length, sha256: SHA256 })]);
        expect(to.started).toEqual([expect.objectContaining({ workspaceId: before.id, cpuLimit: 16, memoryGb: 32 })]);
        expect(from.removed).toEqual([{ workspaceId: before.id, directory: before.path, image: before.image }]);
        expect(await PendingRemoval.count()).toBe(0);
        await expect(pipelines.resume(ada.labId, pipeline.id)).resolves.toMatchObject({ status: 'running' });
    });

    it('leaves the workspace where it was, and says why, when the copy does not arrive intact', async () => {
        const { from, to, first, second, pipeline, failures, drain } = await setup({ corrupt: true });
        await pipelines.pause(ada.labId, pipeline.id);
        const before = await Workspace.findOneByOrFail({ pipelineId: pipeline.id });
        await ask(pipeline.id, second.id);

        expect(failures).toEqual([]);
        expect(await drain()).toEqual([expect.objectContaining({ message: 'Runner::ArchiveCorrupt' })]);
        expect(await pipelines.read(ada.labId, pipeline.id)).toMatchObject({ clusterId: first.id, movingTo: null, status: 'paused' });
        expect(await Workspace.findOneByOrFail({ pipelineId: pipeline.id })).toMatchObject({ clusterId: first.id });
        expect((await FleetRun.findOneByOrFail({ pipelineId: pipeline.id })).state).toBe('running');
        expect(from.removed).toEqual([]);
        expect(to.removed).toEqual([{ workspaceId: before.id, directory: before.path, image: before.image }]);
        expect((await AgentMessage.findOneByOrFail({ pipelineId: pipeline.id, toId: RESEARCHER })).body).toContain('did not finish, because the copy did not match the original');
        expect(await PendingRemoval.count()).toBe(0);
    });

    it('pauses a running pipeline by itself, moves it and resumes it on the new machine', async () => {
        const { to, second, pipeline, drain } = await setup();
        const asked = await ask(pipeline.id, second.id);

        expect(asked.data()).toMatchObject({ movingTo: second.id, status: 'paused' });
        expect(await FleetRun.findOneByOrFail({ pipelineId: pipeline.id })).toMatchObject({ state: 'moving', resumesAfterMove: true });
        expect(await drain()).toEqual([]);
        expect(await pipelines.read(ada.labId, pipeline.id)).toMatchObject({ clusterId: second.id, movingTo: null, status: 'running' });
        expect(await FleetRun.findOneByOrFail({ pipelineId: pipeline.id })).toMatchObject({ state: 'running', resumesAfterMove: false });
        expect(to.unpacked).toHaveLength(1);
    });

    it('leaves a pipeline the researcher paused paused after the move', async () => {
        const { second, pipeline, drain } = await setup();
        await pipelines.pause(ada.labId, pipeline.id);
        await ask(pipeline.id, second.id);

        expect(await FleetRun.findOneByOrFail({ pipelineId: pipeline.id })).toMatchObject({ resumesAfterMove: false });
        expect(await drain()).toEqual([]);
        expect(await pipelines.read(ada.labId, pipeline.id)).toMatchObject({ clusterId: second.id, status: 'paused' });
    });

    it('carries on where it was, resumed, when the move of a running pipeline fails', async () => {
        const { first, second, pipeline, drain } = await setup({ corrupt: true });
        await ask(pipeline.id, second.id);

        expect(await drain()).toEqual([expect.objectContaining({ message: 'Runner::ArchiveCorrupt' })]);
        expect(await pipelines.read(ada.labId, pipeline.id)).toMatchObject({ clusterId: first.id, movingTo: null, status: 'running' });
        expect((await AgentMessage.findOneByOrFail({ pipelineId: pipeline.id, toId: RESEARCHER })).body).toContain('the pipeline carries on there');
    });

    it('stops what is running in the workspace instead of refusing to move it', async () => {
        const { from, second, pipeline, drain } = await setup();
        const workspace = await Workspace.findOneByOrFail({ pipelineId: pipeline.id });
        const [orchestrator] = await new AgentService().listOf(ada.labId, pipeline.id);
        await Terminal.create({ labId: ada.labId, workspaceId: workspace.id, pipelineId: pipeline.id, agentId: orchestrator.id, title: 'Run LAMMPS', cwd: '.', command: 'lmp -in in.melt', state: 'running', exitCode: null, startedAt: new Date() }).save();

        expect((await ask(pipeline.id, second.id)).data().movingTo).toBe(second.id);
        expect(await drain()).toEqual([]);
        expect(from.calls).toEqual(['stop', 'pack', 'drop']);
        expect((await pipelines.read(ada.labId, pipeline.id)).clusterId).toBe(second.id);
    });

    it('waits for an agent that is in the middle of a step before it copies anything', async () => {
        const { second, pipeline, drain } = await setup();
        await AgentLoop.update({ pipelineId: pipeline.id }, { state: 'thinking', claimedBy: 'a-step-in-flight' });
        await ask(pipeline.id, second.id);
        setTimeout(() => void AgentLoop.update({ pipelineId: pipeline.id }, { state: 'idle', claimedBy: null }), 400);
        const startedAt = Date.now();

        expect(await drain()).toEqual([]);
        expect(Date.now() - startedAt).toBeGreaterThanOrEqual(900);
        expect(await pipelines.read(ada.labId, pipeline.id)).toMatchObject({ clusterId: second.id, movingTo: null });
    });

    it('refuses a machine that is offline, one of another lab and a second move while one is under way', async () => {
        const { second, pipeline } = await setup();
        const offline = await clusterOf(ada.labId, 'scr_never-connected');
        const theirs = await clusterOf(grace.labId, null);
        await pipelines.pause(ada.labId, pipeline.id);

        expectError(await ask(pipeline.id, offline.id), 409, 'Pipeline::ClusterOffline');
        expectError(await ask(pipeline.id, theirs.id), 400, 'Pipeline::UnknownCluster');
        expectError(await ask(pipeline.id, second.id, grace.researcherId), 404, 'Pipeline::NotFound');
        expect((await ask(pipeline.id, second.id)).data().movingTo).toBe(second.id);
        expectError(await ask(pipeline.id, second.id), 409, 'Pipeline::Moving');
        await expect(pipelines.resume(ada.labId, pipeline.id)).rejects.toMatchObject({ message: 'Pipeline::Moving' });
        await expect(pipelines.remove(ada.labId, pipeline.id)).rejects.toMatchObject({ message: 'Pipeline::Moving' });
    });

    it('answers a move to the machine it is already on with the pipeline as it is', async () => {
        const { first, pipeline, drain } = await setup();
        await pipelines.pause(ada.labId, pipeline.id);
        const asked = await ask(pipeline.id, first.id);

        expect(asked.data()).toMatchObject({ clusterId: first.id, movingTo: null });
        expect(await drain()).toEqual([]);
        expect((await FleetRun.findOneByOrFail({ pipelineId: pipeline.id })).state).toBe('running');
    });

    it('switches machine at once, without copying anything, while the workspace has not started, and starts on the new one', async () => {
        const { to, first, second, pipeline, drain } = await setup({ source: false });
        expect(first.id).not.toBe(second.id);
        expect((await FleetRun.findOneByOrFail({ pipelineId: pipeline.id })).state).toBe('starting');
        expect((await pipelines.read(ada.labId, pipeline.id)).workspaceId).toBeNull();
        const asked = await ask(pipeline.id, second.id);

        expect(asked.data()).toMatchObject({ clusterId: second.id, movingTo: null });
        expect(to.calls).toEqual([]);
        expect(await Workspace.countBy({ pipelineId: pipeline.id })).toBe(0);
        expect(await drain()).toEqual([]);
        expect(await Workspace.findOneByOrFail({ pipelineId: pipeline.id })).toMatchObject({ clusterId: second.id });
        expect(to.started).toHaveLength(1);
    });

    it('finishes a move a dead process had claimed, once', async () => {
        const { to, second, pipeline, drain } = await setup();
        await pipelines.pause(ada.labId, pipeline.id);
        await ask(pipeline.id, second.id);
        await FleetRun.update({ pipelineId: pipeline.id }, { claimedBy: 'a-process-that-died' });
        await resumeMoves();

        expect(await drain()).toEqual([]);
        expect(await pipelines.read(ada.labId, pipeline.id)).toMatchObject({ clusterId: second.id, movingTo: null });
        expect(to.unpacked).toHaveLength(1);
    });
});
