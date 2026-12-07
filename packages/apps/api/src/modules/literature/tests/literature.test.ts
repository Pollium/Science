import LiteratureService, { NewQuestion } from '@/modules/literature/services/literature';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { NEW_PIPELINE, Signed, aLab, aPipeline } from '@/modules/pipelines/tests/fixtures';
import { heard } from '@/modules/pipelines/tests/heard';
import { eventBus } from '@pollium/readable/events/EventBus';
import { expectError, request } from '@pollium/readable/testing/request';
import { literatureRoutes } from '@science/contracts/literature/routes';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { useApp } from '@tests/app';
import { beforeEach, describe, expect, it } from 'vitest';

const DOSSIER = { searches: 14, sources: ['arXiv', 'Crossref'], coverage: 0.9, closestIds: [], unreadable: 0 };

const questionOf = (text: string): NewQuestion => ({ headline: `${text} in brief`, text, verdict: 'open', evidence: 'Nobody reports it.', papersRead: 12, dossier: DOSSIER });

describe('literature', () => {
    const ctx = useApp();
    const literature = new LiteratureService();
    let ada: Signed;
    let grace: Signed;
    let pipeline: Pipeline;

    beforeEach(async () => {
        ada = await aLab('ada@lab.test');
        grace = await aLab('grace@lab.test');
        pipeline = await aPipeline(ada.labId);
    });

    it('fills in a seed once a surveyor has read it, and adds what it found after the seeds', async () => {
        const frames = heard('live.frame');
        await literature.addPaper(pipeline.id, { title: 'Robust structural identification via polyhedral template matching', authors: 'Larsen, Schmidt, Schiøtz', venue: 'MSMSE 24, 055007', year: 2016, identifier: NEW_PIPELINE.seeds[0], relation: 'seed', note: 'Introduces PTM.' });
        await literature.addPaper(pipeline.id, { title: 'Bond-orientational order in liquids and glasses', authors: 'Steinhardt, Nelson, Ronchetti', venue: 'PRB 28, 784', year: 1983, identifier: '10.1103/PhysRevB.28.784', relation: 'related', note: '' });
        const res = await request(ctx.app, literatureRoutes.papers, { as: ada.researcherId, params: { id: pipeline.id } });
        await eventBus.settled();

        expect(res.data().map((paper) => [paper.year, paper.relation])).toEqual([[2016, 'seed'], [null, 'seed'], [1983, 'related']]);
        expect(frames.filter((frame) => frame.type === 'paper.changed').map((frame) => frame.room)).toEqual([`pipeline:${pipeline.id}`, `pipeline:${pipeline.id}`]);
        expectError(await request(ctx.app, literatureRoutes.papers, { as: grace.researcherId, params: { id: pipeline.id } }), 404, 'Pipeline::NotFound');
        expectError(await request(ctx.app, literatureRoutes.papers, { params: { id: pipeline.id } }), 401, 'Auth::Unauthorized');
    });

    it('lists the candidate questions in the order the fleet raised them', async () => {
        await literature.addQuestion(pipeline.id, questionOf('First'));
        await literature.addQuestion(pipeline.id, questionOf('Second'));
        const res = await request(ctx.app, literatureRoutes.questions, { as: ada.researcherId, params: { id: pipeline.id } });

        expect(res.data().map((question) => [question.text, question.isChosen])).toEqual([['First', false], ['Second', false]]);
        expectError(await request(ctx.app, literatureRoutes.questions, { as: grace.researcherId, params: { id: pipeline.id } }), 404, 'Pipeline::NotFound');
        expectError(await request(ctx.app, literatureRoutes.questions, { params: { id: pipeline.id } }), 401, 'Auth::Unauthorized');
    });

    it('chooses one question, sets the others aside and makes it the pipeline\'s question', async () => {
        const first = await literature.addQuestion(pipeline.id, questionOf('Does order raise the twinning stress?'));
        const second = await literature.addQuestion(pipeline.id, questionOf('Is twinning why the alloy is tougher?'));
        await literature.chooseQuestion(pipeline.id, first.id);
        const chosen = heard('question.chosen');
        const res = await request(ctx.app, literatureRoutes.choose, { as: ada.researcherId, params: { id: pipeline.id, questionId: second.id } });
        const questions = await literature.questionsOf(ada.labId, pipeline.id);
        await eventBus.settled();

        expect(res.data().isChosen).toBe(true);
        expect(questions.map((question) => question.isChosen)).toEqual([false, true]);
        expect(await new PipelineService().read(ada.labId, pipeline.id)).toMatchObject({ headline: 'Is twinning why the alloy is tougher? in brief', question: 'Is twinning why the alloy is tougher?' });
        expect(chosen).toEqual([{ labId: ada.labId, pipelineId: pipeline.id, questionId: second.id }]);
    });

    it('chooses only a question of the caller\'s pipeline', async () => {
        const question = await literature.addQuestion(pipeline.id, questionOf('Open'));
        const other = await aPipeline(ada.labId);

        expectError(await request(ctx.app, literatureRoutes.choose, { as: ada.researcherId, params: { id: other.id, questionId: question.id } }), 404, 'Literature::QuestionNotFound');
        expectError(await request(ctx.app, literatureRoutes.choose, { as: grace.researcherId, params: { id: pipeline.id, questionId: question.id } }), 404, 'Pipeline::NotFound');
        expectError(await request(ctx.app, literatureRoutes.choose, { params: { id: pipeline.id, questionId: question.id } }), 401, 'Auth::Unauthorized');
    });
});
