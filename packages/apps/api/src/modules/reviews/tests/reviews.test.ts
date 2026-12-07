import AgentService from '@/modules/agents/services/agents';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { Signed, aLab, aPipeline } from '@/modules/pipelines/tests/fixtures';
import { heard } from '@/modules/pipelines/tests/heard';
import ReviewService from '@/modules/reviews/services/reviews';
import { eventBus } from '@pollium/readable/events/EventBus';
import { expectError, request } from '@pollium/readable/testing/request';
import { Agent } from '@science/contracts/agents/domain';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { ReviewItem, ReviewKind } from '@science/contracts/reviews/domain';
import { reviewRoutes } from '@science/contracts/reviews/routes';
import { useApp } from '@tests/app';
import { beforeEach, describe, expect, it } from 'vitest';

const FIGURE = 'figures/fig1.pdf';
const CLAIMS = [{ id: 'k1', text: 'No study separates nucleation stress from site.', evidence: '63 papers read', strength: 'strong' as const }];

describe('reviews', () => {
    const ctx = useApp();
    const reviews = new ReviewService();
    const pipelines = new PipelineService();
    let ada: Signed;
    let grace: Signed;
    let pipeline: Pipeline;
    let lead: Agent;

    const ask = (kind: ReviewKind, on: Pipeline = pipeline, agent: Agent = lead): Promise<ReviewItem> => reviews.request(on.id, { agentId: agent.id, kind, title: `Approve the ${kind}`, summary: 'Two of three questions are answered.', claims: CLAIMS, figure: kind === 'figure' ? FIGURE : null });

    beforeEach(async () => {
        ada = await aLab('ada@lab.test');
        grace = await aLab('grace@lab.test');
        pipeline = await aPipeline(ada.labId);
        lead = await new AgentService().create(pipeline.id, { role: 'lead', name: 'Lead', model: 'claude-opus-5-5', status: 'working', task: 'Weighing the candidate questions', lane: 1, row: 0 });
    });

    it('holds the pipeline and the asking agent while a question waits for the researcher', async () => {
        const frames = heard('live.frame');
        const review = await ask('question');
        const [, agent] = await new AgentService().listOf(ada.labId, pipeline.id);
        await eventBus.settled();

        expect(review.state).toBe('waiting');
        expect(agent).toMatchObject({ status: 'waiting', task: 'Weighing the candidate questions' });
        expect((await pipelines.read(ada.labId, pipeline.id)).status).toBe('waiting');
        expect(frames.filter((frame) => frame.type === 'review.changed')).toEqual([{ room: `lab:${ada.labId}`, type: 'review.changed', data: review }]);
    });

    it('keeps the pipeline running while only a figure waits', async () => {
        await ask('figure');

        expect((await pipelines.read(ada.labId, pipeline.id)).status).toBe('running');
    });

    it('decides a question, a figure, a claim and a limit by itself on autopilot and still waits for the paper', async () => {
        await pipelines.setAutopilot(ada.labId, pipeline.id, true);
        const decided = heard('review.decided');
        const states = [];
        for(const kind of ['question', 'figure', 'claim', 'limit'] as const) states.push((await ask(kind)).state);
        const paper = await ask('paper');
        await eventBus.settled();

        expect(states).toEqual(['approved', 'approved', 'approved', 'approved']);
        expect(decided.map((event) => event.kind)).toEqual(['question', 'figure', 'claim', 'limit']);
        expect(decided.every((event) => event.note.includes('autopilot'))).toBe(true);
        expect(paper.state).toBe('waiting');
        expect((await pipelines.read(ada.labId, pipeline.id)).status).toBe('review');
    });

    it('approves what already waits when autopilot is turned on and leaves the paper', async () => {
        const question = await ask('question');
        const figure = await ask('figure');
        const paper = await ask('paper');
        await pipelines.setAutopilot(ada.labId, pipeline.id, true);
        await eventBus.settled();
        const listed = await reviews.listOf(ada.labId, pipeline.id);

        expect(Object.fromEntries(listed.map((review) => [review.id, review.state]))).toEqual({ [question.id]: 'approved', [figure.id]: 'approved', [paper.id]: 'waiting' });
    });

    it('lists what waits in the caller\'s lab, newest first', async () => {
        const older = await ask('figure');
        const newer = await ask('question');
        const theirs = await aPipeline(grace.labId);
        const theirLead = await new AgentService().create(theirs.id, { role: 'lead', name: 'Lead', model: 'claude-opus-5-5', status: 'working', task: 'Reading', lane: 1, row: 0 });
        await ask('paper', theirs, theirLead);
        const res = await request(ctx.app, reviewRoutes.list, { as: ada.researcherId });

        expect(res.data().map((review) => review.id)).toEqual([newer.id, older.id]);
        expectError(await request(ctx.app, reviewRoutes.list), 401, 'Auth::Unauthorized');
    });

    it('lists the reviews of one pipeline of the caller\'s lab, each naming the figure it is about', async () => {
        const review = await ask('figure');
        const listed = (await request(ctx.app, reviewRoutes.ofPipeline, { as: ada.researcherId, params: { id: pipeline.id } })).data();

        expect(listed).toEqual([review]);
        expect(listed.map((entry) => entry.figure)).toEqual([FIGURE]);
        expectError(await request(ctx.app, reviewRoutes.ofPipeline, { as: grace.researcherId, params: { id: pipeline.id } }), 404, 'Pipeline::NotFound');
        expectError(await request(ctx.app, reviewRoutes.ofPipeline, { params: { id: pipeline.id } }), 401, 'Auth::Unauthorized');
    });

    it('approves a question, hands the work back to the agent and lets the pipeline run', async () => {
        const review = await ask('question');
        const decided = heard('review.decided');
        const res = await request(ctx.app, reviewRoutes.decide, { as: ada.researcherId, params: { id: pipeline.id, reviewId: review.id }, body: { state: 'approved', note: '' } });
        const [, agent] = await new AgentService().listOf(ada.labId, pipeline.id);
        await eventBus.settled();

        expect(res.data().state).toBe('approved');
        expect(agent).toMatchObject({ status: 'working', task: 'Starting the experiments you approved' });
        expect((await pipelines.read(ada.labId, pipeline.id)).status).toBe('running');
        expect(decided).toEqual([{ labId: ada.labId, pipelineId: pipeline.id, reviewId: review.id, agentId: lead.id, kind: 'question', state: 'approved', note: '' }]);
    });

    it('sends a review back only with a note, and decides it once', async () => {
        const review = await ask('paper');
        const target = { as: ada.researcherId, params: { id: pipeline.id, reviewId: review.id } };
        expectError(await request(ctx.app, reviewRoutes.decide, { ...target, body: { state: 'changes', note: ' ' } }), 400, 'Review::NoteMissing');
        const sent = await request(ctx.app, reviewRoutes.decide, { ...target, body: { state: 'changes', note: 'Say less about clustering.' } });

        expect(sent.data().state).toBe('changes');
        expectError(await request(ctx.app, reviewRoutes.decide, { ...target, body: { state: 'approved', note: '' } }), 409, 'Review::Decided');
    });

    it('lets the agent decide on its own and keeps a paused pipeline paused', async () => {
        const review = await ask('question');
        await pipelines.pause(ada.labId, pipeline.id);
        await request(ctx.app, reviewRoutes.decide, { as: ada.researcherId, params: { id: pipeline.id, reviewId: review.id }, body: { state: 'delegated', note: '' } });
        const [, agent] = await new AgentService().listOf(ada.labId, pipeline.id);

        expect(agent.task).toBe('Deciding on its own, and will tell you what it chose');
        expect((await pipelines.read(ada.labId, pipeline.id)).status).toBe('paused');
        expect((await pipelines.resume(ada.labId, pipeline.id)).status).toBe('running');
    });

    it('refuses a decision from another lab, on another pipeline or without a session', async () => {
        const review = await ask('figure');
        const other = await aPipeline(ada.labId);
        const body = { state: 'rejected' as const, note: '' };

        expectError(await request(ctx.app, reviewRoutes.decide, { as: grace.researcherId, params: { id: pipeline.id, reviewId: review.id }, body }), 404, 'Pipeline::NotFound');
        expectError(await request(ctx.app, reviewRoutes.decide, { as: ada.researcherId, params: { id: other.id, reviewId: review.id }, body }), 404, 'Review::NotFound');
        expectError(await request(ctx.app, reviewRoutes.decide, { params: { id: pipeline.id, reviewId: review.id }, body }), 401, 'Auth::Unauthorized');
    });
});
