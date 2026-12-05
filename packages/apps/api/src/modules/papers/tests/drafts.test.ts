import DraftService, { NewDraft } from '@/modules/papers/services/drafts';
import { Signed, aLab, aPipeline } from '@/modules/pipelines/tests/fixtures';
import { heard } from '@/modules/pipelines/tests/heard';
import { eventBus } from '@pollium/readable/events/EventBus';
import { expectError, request } from '@pollium/readable/testing/request';
import { paperRoutes } from '@science/contracts/papers/routes';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { useApp } from '@tests/app';
import { beforeEach, describe, expect, it } from 'vitest';

const DRAFT: NewDraft = {
    title: 'Telling stacking faults from fcc near the melting point',
    authors: 'Drafted by the Science fleet for review',
    abstract: 'Structure classifiers are validated on bulk crystals.',
    sections: [{ heading: '1  Introduction', paragraphs: [{ id: 'p1', text: 'Much of what atomistic simulation tells us is read off a snapshot.' }] }],
    figures: [{ id: 'fig:accuracy', label: 'Figure 1', caption: 'Bulk accuracy hides the fault.', path: 'figures/fig1.pdf' }],
    words: 2_840,
    pages: 6
};

describe('paper drafts', () => {
    const ctx = useApp();
    const drafts = new DraftService();
    let ada: Signed;
    let grace: Signed;
    let pipeline: Pipeline;

    beforeEach(async () => {
        ada = await aLab('ada@lab.test');
        grace = await aLab('grace@lab.test');
        pipeline = await aPipeline(ada.labId);
    });

    it('has no draft until the writer saves one', async () => {
        expect((await request(ctx.app, paperRoutes.drafts, { as: ada.researcherId, params: { id: pipeline.id } })).data()).toEqual([]);
    });

    it('keeps one draft per pipeline, the latest the writer saved', async () => {
        await drafts.save(pipeline.id, DRAFT);
        const frames = heard('live.frame');
        await drafts.save(pipeline.id, { ...DRAFT, words: 3_100, pages: 7 });
        const res = await request(ctx.app, paperRoutes.drafts, { as: ada.researcherId, params: { id: pipeline.id } });
        await eventBus.settled();

        expect(res.data()).toEqual([{ ...DRAFT, pipelineId: pipeline.id, words: 3_100, pages: 7 }]);
        expect(frames.map((frame) => [frame.room, frame.type])).toEqual([[`pipeline:${pipeline.id}`, 'draft.changed']]);
    });

    it('shows a draft to the pipeline\'s lab only', async () => {
        expectError(await request(ctx.app, paperRoutes.drafts, { as: grace.researcherId, params: { id: pipeline.id } }), 404, 'Pipeline::NotFound');
        expectError(await request(ctx.app, paperRoutes.drafts, { params: { id: pipeline.id } }), 401, 'Auth::Unauthorized');
    });
});
