import { runnerHub } from '@/modules/clusters/services/runner-hub';
import { fakeRunner, runnerUrl } from '@/modules/clusters/tests/support';
import PendingRemoval from '@/modules/fleet/models/PendingRemoval';
import { CREDENTIAL, connectRunner, jobsRunner, machineOf, scriptedGateway, startPipeline, workspaceFiles } from '@/modules/fleet/tests/support';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { Signed, aLab } from '@/modules/pipelines/tests/fixtures';
import { seedSample } from '@/modules/sample/services/sample';
import { sampleId } from '@/modules/sample/services/sample-id';
import Workspace from '@/modules/workspaces/models/Workspace';
import { eventBus } from '@pollium/readable/events/EventBus';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { useApp } from '@tests/app';
import { In } from 'typeorm';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const SAMPLES = ['ptm-thermal', 'wre-revision', 'hea-cryo'];

describe('removing a pipeline cleans up its workspace', () => {
    const ctx = useApp();
    const runners: GatewayClient[] = [];
    const pipelines = new PipelineService();
    let url = '';
    let ada: Signed;

    beforeAll(async () => {
        url = await runnerUrl(ctx.app);
    });

    beforeEach(async () => {
        ada = await aLab('ada@lab.test');
    });

    afterEach(() => {
        for(const runner of runners.splice(0)) runner.close();
        vi.unstubAllGlobals();
        vi.unstubAllEnvs();
        vi.restoreAllMocks();
    });

    const provisioned = async (answers: Record<string, (data: unknown, bytes?: Uint8Array) => unknown>) => {
        scriptedGateway({ 'Orchestrator': [{ text: 'Planning.' }] });
        const machine = await machineOf(ada.labId);
        runners.push(await connectRunner(url, answers));
        const drain = jobsRunner();
        const pipeline = await startPipeline(ada.labId, machine, {});
        expect(await drain()).toEqual([]);

        return { clusterId: machine.cluster.id, pipelineId: pipeline.id, workspace: await Workspace.findOneByOrFail({ pipelineId: pipeline.id }) };
    };

    it('asks the workspace\'s machine to remove its container and folder', async () => {
        const { removed, answers } = workspaceFiles();
        const { pipelineId, workspace } = await provisioned(answers);
        await pipelines.remove(ada.labId, pipelineId);
        await eventBus.settled();

        expect(removed).toEqual([{ workspaceId: workspace.id, directory: `pipelines/${pipelineId}`, image: 'science-workspace:dev' }]);
        expect(await Workspace.countBy({ pipelineId })).toBe(0);
        expect(await PendingRemoval.count()).toBe(0);
    });

    it('keeps the removal while the machine is offline and sends it once its runner connects again', async () => {
        const { removed, answers } = workspaceFiles();
        const { clusterId, pipelineId, workspace } = await provisioned(answers);
        for(const runner of runners.splice(0)) runner.close();
        await vi.waitFor(() => expect(runnerHub.isConnected(clusterId)).toBe(false));
        await pipelines.remove(ada.labId, pipelineId);
        await eventBus.settled();

        expect(removed).toEqual([]);
        expect(await Workspace.countBy({ pipelineId })).toBe(0);
        expect(await PendingRemoval.findBy({ clusterId })).toEqual([expect.objectContaining({ workspaceId: workspace.id, directory: `pipelines/${pipelineId}` })]);

        runners.push(await connectRunner(url, answers));
        await vi.waitFor(() => expect(removed).toEqual([{ workspaceId: workspace.id, directory: `pipelines/${pipelineId}`, image: 'science-workspace:dev' }]));
        await eventBus.settled();

        expect(await PendingRemoval.count()).toBe(0);
    });

    it('never asks a machine to touch the files of a sample pipeline', async () => {
        vi.stubEnv('RUNNER_CREDENTIAL', CREDENTIAL);
        await seedSample(ada.labId);
        const calls = vi.spyOn(runnerHub, 'call');
        runners.push(await fakeRunner(url, CREDENTIAL, workspaceFiles().answers));
        const pipelineIds = SAMPLES.map((key) => sampleId(ada.labId, `pipeline:${key}`));
        for(const pipelineId of pipelineIds) await pipelines.remove(ada.labId, pipelineId);
        await eventBus.settled();

        expect(runnerHub.isConnected(sampleId(ada.labId, 'cluster:ws-office'))).toBe(true);
        expect(calls).not.toHaveBeenCalled();
        expect(await PendingRemoval.count()).toBe(0);
        expect(await Workspace.countBy({ pipelineId: In(pipelineIds) })).toBe(0);
    });
});
