import { Signed, aLab, aPipeline } from '@/modules/pipelines/tests/fixtures';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { heard } from '@/modules/pipelines/tests/heard';
import CommentService, { NewComment } from '@/modules/reviews/services/comments';
import { eventBus } from '@pollium/readable/events/EventBus';
import { expectError, request } from '@pollium/readable/testing/request';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { reviewRoutes } from '@science/contracts/reviews/routes';
import { useApp } from '@tests/app';
import { beforeEach, describe, expect, it } from 'vitest';

const COMMENT: NewComment = {
    author: 'editor',
    file: 'paper/sections/introduction.tex',
    from: 3,
    to: 6,
    body: 'Three challenges arrive as a list.',
    proposal: 'Tungsten is the leading candidate for the divertor.',
    isRewrite: true
};

describe('paper comments', () => {
    const ctx = useApp();
    const comments = new CommentService();
    let ada: Signed;
    let grace: Signed;
    let pipeline: Pipeline;

    beforeEach(async () => {
        ada = await aLab('ada@lab.test');
        grace = await aLab('grace@lab.test');
        pipeline = await aPipeline(ada.labId);
    });

    it('lists the fleet\'s comments open, in the order they were made', async () => {
        await comments.add(pipeline.id, COMMENT);
        await comments.add(pipeline.id, { ...COMMENT, author: 'citations', from: 16, to: 16 });
        const res = await request(ctx.app, reviewRoutes.comments, { as: ada.researcherId, params: { id: pipeline.id } });

        expect(res.data().map((comment) => [comment.author, comment.decision])).toEqual([['editor', 'open'], ['citations', 'open']]);
        expectError(await request(ctx.app, reviewRoutes.comments, { as: grace.researcherId, params: { id: pipeline.id } }), 404, 'Pipeline::NotFound');
        expectError(await request(ctx.app, reviewRoutes.comments, { params: { id: pipeline.id } }), 401, 'Auth::Unauthorized');
    });

    it('applies, dismisses and undoes a comment and tells the fleet each time', async () => {
        const comment = await comments.add(pipeline.id, COMMENT);
        const decided = heard('comment.decided');
        const frames = heard('live.frame');
        const target = { as: ada.researcherId, params: { id: pipeline.id, commentId: comment.id } };
        const applied = await request(ctx.app, reviewRoutes.decideComment, { ...target, body: { decision: 'applied' } });
        const undone = await request(ctx.app, reviewRoutes.decideComment, { ...target, body: { decision: 'open' } });
        const dismissed = await request(ctx.app, reviewRoutes.decideComment, { ...target, body: { decision: 'dismissed' } });
        await eventBus.settled();

        expect([applied, undone, dismissed].map((res) => res.data().decision)).toEqual(['applied', 'open', 'dismissed']);
        expect(decided.map((event) => event.decision)).toEqual(['applied', 'open', 'dismissed']);
        expect(frames.map((frame) => frame.room)).toEqual(Array.from({ length: 3 }, () => `pipeline:${pipeline.id}`));
    });

    it('approves a comment the moment the fleet makes it when the pipeline is on autopilot', async () => {
        await new PipelineService().setAutopilot(ada.labId, pipeline.id, true);
        const decided = heard('comment.decided');
        const comment = await comments.add(pipeline.id, COMMENT);
        await eventBus.settled();

        expect(comment.decision).toBe('approved');
        expect(decided.map((event) => event.decision)).toEqual(['approved']);
    });

    it('approves the comments that are open when autopilot is turned on and keeps the dismissed one', async () => {
        const open = await comments.add(pipeline.id, COMMENT);
        const dismissed = await comments.add(pipeline.id, { ...COMMENT, from: 16, to: 16 });
        await comments.decide(ada.labId, pipeline.id, dismissed.id, { decision: 'dismissed' });
        await new PipelineService().setAutopilot(ada.labId, pipeline.id, true);
        await eventBus.settled();
        const listed = await comments.listOf(ada.labId, pipeline.id);

        expect(Object.fromEntries(listed.map((comment) => [comment.id, comment.decision]))).toEqual({ [open.id]: 'approved', [dismissed.id]: 'dismissed' });
    });

    it('refuses a decision from another lab, on another pipeline or without a session', async () => {
        const comment = await comments.add(pipeline.id, COMMENT);
        const other = await aPipeline(ada.labId);
        const body = { decision: 'dismissed' as const };

        expectError(await request(ctx.app, reviewRoutes.decideComment, { as: grace.researcherId, params: { id: pipeline.id, commentId: comment.id }, body }), 404, 'Pipeline::NotFound');
        expectError(await request(ctx.app, reviewRoutes.decideComment, { as: ada.researcherId, params: { id: other.id, commentId: comment.id }, body }), 404, 'Review::CommentNotFound');
        expectError(await request(ctx.app, reviewRoutes.decideComment, { params: { id: pipeline.id, commentId: comment.id }, body }), 401, 'Auth::Unauthorized');
    });
});
