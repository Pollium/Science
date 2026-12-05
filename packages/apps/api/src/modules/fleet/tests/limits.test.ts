import AgentMessageModel from '@/modules/agents/models/AgentMessage';
import AgentService from '@/modules/agents/services/agents';
import { runnerUrl } from '@/modules/clusters/tests/support';
import AgentLoop from '@/modules/fleet/models/AgentLoop';
import FleetRun from '@/modules/fleet/models/FleetRun';
import { mayStartCall } from '@/modules/fleet/services/limits';
import { sweep } from '@/modules/fleet/services/sweep';
import { connectRunner, jobsRunner, machineOf, scriptedGateway, startPipeline, workspaceFiles } from '@/modules/fleet/tests/support';
import PipelineModel from '@/modules/pipelines/models/Pipeline';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { Signed, aLab } from '@/modules/pipelines/tests/fixtures';
import ReviewService from '@/modules/reviews/services/reviews';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { RESEARCHER } from '@science/contracts/agents/domain';
import { Limits } from '@science/contracts/pipelines/domain';
import { useApp } from '@tests/app';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const OVER_THE_LIMIT = 300;
const TOKEN_LIMIT: Limits = { tokens: 250, spendUsd: null, gpuHours: null };
const UNLIMITED: Limits = { tokens: null, spendUsd: null, gpuHours: null };
const KEEP_GOING = { tokens: OVER_THE_LIMIT, calls: [{ name: 'add_task', args: { title: 'Read the two seed papers', owner: null } }] };

describe('limits', () => {
    const ctx = useApp();
    let url = '';
    let ada: Signed;
    let runner: GatewayClient | null = null;

    beforeAll(async () => {
        url = await runnerUrl(ctx.app);
    });

    beforeEach(async () => {
        ada = await aLab('ada@lab.test');
    });

    afterEach(() => {
        runner?.close();
        vi.unstubAllGlobals();
    });

    const begin = async (limits: Limits) => {
        const asked = scriptedGateway({ 'Orchestrator': [KEEP_GOING, KEEP_GOING, { text: 'Planned.' }] });
        const machine = await machineOf(ada.labId);
        runner = await connectRunner(url, workspaceFiles().answers);
        const drain = jobsRunner();
        const pipeline = await startPipeline(ada.labId, machine, { limits });

        expect(await drain()).toEqual([]);

        return { asked, drain, pipeline };
    };

    it('pauses the run before the next step once a limit is reached, and says why in a review', async () => {
        const { asked, drain, pipeline } = await begin(TOKEN_LIMIT);
        const [review] = await new ReviewService().listOf(ada.labId, pipeline.id);

        expect(asked).toHaveLength(1);
        expect((await new PipelineService().read(ada.labId, pipeline.id)).status).toBe('paused');
        expect(review).toMatchObject({ kind: 'limit', state: 'waiting', title: 'The fleet reached its token limit' });
        expect(review.summary).toContain('It has spent 300 tokens of the 250 tokens you allowed, and approving gives it another 250 tokens.');
        expect((await FleetRun.findOneByOrFail({ pipelineId: pipeline.id })).state).toBe('halted');

        await sweep();

        expect(await drain()).toEqual([]);
        expect(asked).toHaveLength(1);
    });

    it('raises the limit by as much as was first set and carries on when the researcher approves', async () => {
        const { asked, drain, pipeline } = await begin(TOKEN_LIMIT);
        const [review] = await new ReviewService().listOf(ada.labId, pipeline.id);
        await new ReviewService().decide(ada.labId, pipeline.id, review.id, { state: 'approved', note: '' });

        expect(await drain()).toEqual([]);
        expect(asked).toHaveLength(2);
        expect((await new PipelineService().read(ada.labId, pipeline.id)).limits.tokens).toBe(500);
        expect((await new ReviewService().listOf(ada.labId, pipeline.id)).filter((entry) => entry.state === 'waiting')).toHaveLength(1);
    });

    it('stays paused when the researcher rejects, and stops at the same limit again if resumed', async () => {
        const { asked, drain, pipeline } = await begin(TOKEN_LIMIT);
        const [review] = await new ReviewService().listOf(ada.labId, pipeline.id);
        await new ReviewService().decide(ada.labId, pipeline.id, review.id, { state: 'rejected', note: '' });

        expect(await drain()).toEqual([]);
        expect((await new PipelineService().read(ada.labId, pipeline.id)).status).toBe('paused');
        expect((await AgentMessageModel.findBy({ pipelineId: pipeline.id, toId: RESEARCHER })).map((message) => message.body)).toEqual([expect.stringContaining('The fleet stays paused at its limit')]);

        await new PipelineService().resume(ada.labId, pipeline.id);

        expect(await drain()).toEqual([]);
        expect(asked).toHaveLength(1);
        expect((await new PipelineService().read(ada.labId, pipeline.id)).status).toBe('paused');
        expect((await new ReviewService().listOf(ada.labId, pipeline.id)).map((entry) => entry.state)).toEqual(['waiting', 'rejected']);
    });

    it('leaves no agent shown as working while the run waits at its limit', async () => {
        const surveyor = { calls: [{ name: 'create_agent', args: { role: 'surveyor', name: 'Surveyor', lane: 'Literature', brief: 'Map the area.', start: true } }] };
        const looking = { calls: [{ name: 'list_files', args: { folder: 'paper' } }] };
        scriptedGateway({ 'Orchestrator': [surveyor, KEEP_GOING], 'Surveyor': [looking, looking] });
        const machine = await machineOf(ada.labId);
        runner = await connectRunner(url, workspaceFiles().answers);
        const drain = jobsRunner();
        const pipeline = await startPipeline(ada.labId, machine, { limits: TOKEN_LIMIT });

        expect(await drain()).toEqual([]);
        expect((await FleetRun.findOneByOrFail({ pipelineId: pipeline.id })).state).toBe('halted');
        expect((await new AgentService().listOf(ada.labId, pipeline.id)).map(({ name, status }) => ({ name, status }))).toEqual([{ name: 'Orchestrator', status: 'waiting' }, { name: 'Surveyor', status: 'idle' }]);
    });

    it('sets no cap when the pipeline is unlimited', async () => {
        const { asked, pipeline } = await begin(UNLIMITED);

        expect(asked).toHaveLength(3);
        expect(await new ReviewService().listOf(ada.labId, pipeline.id)).toEqual([]);
        expect((await AgentLoop.findOneByOrFail({ pipelineId: pipeline.id })).state).toBe('idle');
    });

    it('stops scheduling while the researcher has paused the pipeline, and continues on resume', async () => {
        const asked = scriptedGateway({ 'Orchestrator': [{ text: 'Planned.' }, { text: 'Back at it.' }] });
        const machine = await machineOf(ada.labId);
        runner = await connectRunner(url, workspaceFiles().answers);
        const drain = jobsRunner();
        const pipeline = await startPipeline(ada.labId, machine, { limits: UNLIMITED });
        await drain();
        const orchestrator = await AgentLoop.findOneByOrFail({ pipelineId: pipeline.id });
        await new PipelineService().pause(ada.labId, pipeline.id);
        await new AgentService().send(ada.labId, pipeline.id, { toId: orchestrator.agentId, body: 'Are you there?' });

        expect(await drain()).toEqual([]);
        expect(asked).toHaveLength(1);

        await new PipelineService().resume(ada.labId, pipeline.id);

        expect(await drain()).toEqual([]);
        expect(asked).toHaveLength(2);
        expect(asked[1].messages.at(-1)?.content).toBe('The researcher wrote to you: Are you there?');
    });
});

describe('a call near a limit', () => {
    const near = (tokens: number, limit: number) => Object.assign(new PipelineModel(), { tokens, costUsd: 0, limits: { tokens: limit, spendUsd: null, gpuHours: null } });

    it('waits for the calls already in flight when they could carry the run past its limit', () => {
        expect(mayStartCall(near(50_000, 100_000), 0)).toBe(true);
        expect(mayStartCall(near(50_000, 100_000), 1)).toBe(true);
        expect(mayStartCall(near(70_000, 100_000), 1)).toBe(false);
        expect(mayStartCall(near(95_000, 100_000), 0)).toBe(true);
        expect(mayStartCall(Object.assign(new PipelineModel(), { tokens: 90_000, costUsd: 9, limits: { tokens: null, spendUsd: 10, gpuHours: null } }), 1)).toBe(false);
        expect(mayStartCall(Object.assign(new PipelineModel(), { tokens: 90_000, costUsd: 9, limits: { tokens: null, spendUsd: null, gpuHours: null } }), 7)).toBe(true);
    });
});
