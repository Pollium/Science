import { draftOf, sectionNamesOf } from '@/modules/fleet/services/draft';
import { MAIN, PAPER } from '@/modules/fleet/services/paper';
import { aLab, Signed } from '@/modules/pipelines/tests/fixtures';
import { sampleId } from '@/modules/sample/services/sample-id';
import { seedMachines } from '@/modules/sample/services/seeds/machines';
import { seedPipelines } from '@/modules/sample/services/seeds/pipelines';
import Workspace from '@/modules/workspaces/models/Workspace';
import { request } from '@pollium/readable/testing/request';
import { agentRoutes } from '@science/contracts/agents/routes';
import { literatureRoutes } from '@science/contracts/literature/routes';
import { DraftFigure } from '@science/contracts/papers/domain';
import { paperRoutes } from '@science/contracts/papers/routes';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { reviewRoutes } from '@science/contracts/reviews/routes';
import { taskRoutes } from '@science/contracts/tasks/routes';
import { useApp } from '@tests/app';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

const figuresOnDisk = async (directory: string): Promise<DraftFigure[]> => {
    const files = new Set((await readdir(directory, { recursive: true, withFileTypes: true })).filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name).slice(directory.length + 1)));
    const main = await readFile(join(directory, MAIN), 'utf8');
    const sections = new Map(await Promise.all(sectionNamesOf(main).map(async (name): Promise<[string, string]> => [name, await readFile(join(directory, PAPER, 'sections', `${name}.tex`), 'utf8')])));

    return draftOf({ main, sections, folder: PAPER, files, pdf: null }).figures;
};

const placeOf = ({ id, path }: DraftFigure) => ({ id, path });

describe('the pipelines sample', () => {
    const ctx = useApp();
    let ada: Signed;

    const of = (key: string) => ({ as: ada.researcherId, params: { id: sampleId(ada.labId, `pipeline:${key}`) } });

    beforeEach(async () => {
        ada = await aLab('ada@lab.test');
        await seedPipelines(ada.labId);
    });

    it('opens the five sample pipelines under ids other slices can name', async () => {
        const pipelines = (await request(ctx.app, pipelineRoutes.list, { as: ada.researcherId })).data();
        const ptm = pipelines.find((pipeline) => pipeline.id === sampleId(ada.labId, 'pipeline:ptm-thermal'));

        expect(pipelines.map((pipeline) => pipeline.title)).toHaveLength(5);
        expect(ptm).toMatchObject({ status: 'running', clusterId: sampleId(ada.labId, 'cluster:ws-office'), gatewayId: sampleId(ada.labId, 'gateway:pollium'), workspaceId: sampleId(ada.labId, 'workspace:ws-ptm'), templateId: 'arxiv' });
        expect(ptm?.stages.find((stage) => stage.state === 'active')?.id).toBe('run');
        expect(Date.now() - Date.parse(ptm?.createdAt ?? '')).toBeGreaterThan(51 * HOUR_MS);
        expect(Date.now() - Date.parse(ptm?.updatedAt ?? '')).toBeLessThan(5 * MINUTE_MS);
    });

    it('seats each fleet around its orchestrator, with its messages, tasks and literature', async () => {
        const agents = (await request(ctx.app, agentRoutes.list, of('ptm-thermal'))).data();
        const messages = (await request(ctx.app, agentRoutes.messages, of('ptm-thermal'))).data();
        const tasks = (await request(ctx.app, taskRoutes.list, of('ptm-thermal'))).data();
        const papers = (await request(ctx.app, literatureRoutes.papers, of('hea-cryo'))).data();
        const questions = (await request(ctx.app, literatureRoutes.questions, of('hea-cryo'))).data();
        const ids = new Set(agents.map((agent) => agent.id));

        expect(agents).toHaveLength(16);
        expect(agents.find((agent) => agent.role === 'orchestrator')).toMatchObject({ lane: 0, row: 1 });
        expect(messages.every((message) => ids.has(message.fromId) && ids.has(message.toId))).toBe(true);
        expect(tasks).toHaveLength(22);
        expect(tasks[10]).toMatchObject({ state: 'dropped', note: 'The slab lost atoms to the melt after 1 ns' });
        expect(papers.map((paper) => paper.relation)).toEqual(['seed', 'seed', 'seed', 'answers', 'closest', 'related']);
        expect(questions.find((question) => question.isChosen)?.dossier.closestIds.every((id) => papers.some((paper) => paper.id === id))).toBe(true);
    });

    it('waits for the researcher on three reviews and keeps the comments and drafts', async () => {
        const reviews = (await request(ctx.app, reviewRoutes.list, { as: ada.researcherId })).data();
        const comments = (await request(ctx.app, reviewRoutes.comments, of('wre-revision'))).data();
        const drafts = (await request(ctx.app, paperRoutes.drafts, of('ptm-thermal'))).data();

        expect(reviews.filter((review) => review.state === 'waiting').map((review) => review.kind)).toEqual(['question', 'paper', 'figure']);
        expect(reviews.find((review) => review.kind === 'question')?.agentId).toBe(sampleId(ada.labId, 'agent:hea-cryo:lead'));
        expect(comments.map((comment) => comment.decision)).toEqual(['open', 'open', 'open', 'open', 'open']);
        expect(drafts.map((draft) => draft.figures.map((figure) => figure.path))).toEqual([['figures/fig1.pdf']]);
    });

    it('reads the figures of each draft from its workspace\'s LaTeX, and asks about one of them', async () => {
        await seedMachines(ada.labId);
        const reviews = (await request(ctx.app, reviewRoutes.list, { as: ada.researcherId })).data();

        for(const key of ['ptm-thermal', 'wre-revision']){
            const [draft] = (await request(ctx.app, paperRoutes.drafts, of(key))).data();
            const workspace = await Workspace.findOneByOrFail({ pipelineId: sampleId(ada.labId, `pipeline:${key}`) });

            expect(draft.figures.map(placeOf)).toEqual((await figuresOnDisk(workspace.path)).map(placeOf));
        }
        expect(reviews.filter((review) => review.kind === 'figure').map((review) => [review.pipelineId, review.figure])).toEqual([[sampleId(ada.labId, 'pipeline:ptm-thermal'), 'figures/fig1.pdf']]);
    });
});
