import { RoomFrame } from '@/modules/pipelines/services/live';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { NEW_PIPELINE, Signed, aCluster, aLab, aPipeline, newPipelineFor } from '@/modules/pipelines/tests/fixtures';
import { heard } from '@/modules/pipelines/tests/heard';
import { eventBus } from '@pollium/readable/events/EventBus';
import { expectError, request } from '@pollium/readable/testing/request';
import { agentRoutes } from '@science/contracts/agents/routes';
import { literatureRoutes } from '@science/contracts/literature/routes';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { useApp } from '@tests/app';
import { beforeEach, describe, expect, it } from 'vitest';

describe('pipelines', () => {
    const ctx = useApp();
    const pipelines = new PipelineService();
    let ada: Signed;
    let grace: Signed;

    beforeEach(async () => {
        ada = await aLab('ada@lab.test');
        grace = await aLab('grace@lab.test');
    });

    it('lists the pipelines of the caller\'s lab, newest first', async () => {
        const first = await aPipeline(ada.labId);
        const second = await aPipeline(ada.labId);
        await aPipeline(grace.labId);
        const res = await request(ctx.app, pipelineRoutes.list, { as: ada.researcherId });

        expect(res.status).toBe(200);
        expect(res.data().map((pipeline) => pipeline.id)).toEqual([second.id, first.id]);
    });

    it('creates a pipeline that starts its survey with a planned orchestrator and the seeds unread', async () => {
        const body = await newPipelineFor(ada.labId);
        const created = heard('pipeline.created');
        const res = await request(ctx.app, pipelineRoutes.create, { as: ada.researcherId, body });
        expect(res.status).toBe(201);
        const pipeline = res.data();
        const agents = (await request(ctx.app, agentRoutes.list, { as: ada.researcherId, params: { id: pipeline.id } })).data();
        const papers = (await request(ctx.app, literatureRoutes.papers, { as: ada.researcherId, params: { id: pipeline.id } })).data();
        await eventBus.settled();

        expect(pipeline.status).toBe('running');
        expect(pipeline.stages.find((stage) => stage.state === 'active')?.id).toBe('survey');
        expect(pipeline.limits).toEqual({ tokens: null, spendUsd: 400, gpuHours: null });
        expect(agents.map((agent) => [agent.role, agent.status])).toEqual([['orchestrator', 'planned']]);
        expect(papers.map((paper) => [paper.identifier, paper.relation, paper.title])).toEqual(NEW_PIPELINE.seeds.map((seed) => [seed, 'seed', '']));
        expect(pipeline.seedIds).toEqual(papers.map((paper) => paper.id));
        expect(created).toEqual([{ labId: ada.labId, pipelineId: pipeline.id }]);
    });

    it('keeps a revision on the template of its project', async () => {
        const project = { name: 'wre-manuscript', files: ['main.tex', 'refs.bib'] };
        const res = await request(ctx.app, pipelineRoutes.create, { as: ada.researcherId, body: { ...await newPipelineFor(ada.labId), kind: 'revision', project } });

        expect(res.data().templateId).toBeNull();
        expect(res.data().project).toEqual(project);
    });

    it('refuses a revision without its project and a paper without a known template', async () => {
        const body = await newPipelineFor(ada.labId);
        expectError(await request(ctx.app, pipelineRoutes.create, { as: ada.researcherId, body: { ...body, kind: 'revision' } }), 400, 'Pipeline::ProjectMissing');
        expectError(await request(ctx.app, pipelineRoutes.create, { as: ada.researcherId, body: { ...body, templateId: 'acm' } }), 400, 'Pipeline::UnknownTemplate');
        expectError(await request(ctx.app, pipelineRoutes.create, { as: ada.researcherId, body: { ...NEW_PIPELINE, clusterId: 'hpc-lab' } }), 400, 'Request::InvalidId');
    });

    it('refuses a machine or a gateway of another lab', async () => {
        const body = await newPipelineFor(ada.labId);
        const theirs = await newPipelineFor(grace.labId);

        expectError(await request(ctx.app, pipelineRoutes.create, { as: ada.researcherId, body: { ...body, clusterId: (await aCluster(grace.labId)).id } }), 400, 'Pipeline::UnknownCluster');
        expectError(await request(ctx.app, pipelineRoutes.create, { as: ada.researcherId, body: { ...body, gatewayId: theirs.gatewayId } }), 400, 'Pipeline::UnknownGateway');
    });

    it('reads a pipeline of the caller\'s lab only', async () => {
        const pipeline = await aPipeline(ada.labId);

        expect((await request(ctx.app, pipelineRoutes.read, { as: ada.researcherId, params: { id: pipeline.id } })).data().title).toBe(NEW_PIPELINE.title);
        expectError(await request(ctx.app, pipelineRoutes.read, { as: grace.researcherId, params: { id: pipeline.id } }), 404, 'Pipeline::NotFound');
        expectError(await request(ctx.app, pipelineRoutes.read, { params: { id: pipeline.id } }), 401, 'Auth::Unauthorized');
    });

    it('pauses and resumes back to where the pipeline was', async () => {
        const pipeline = await aPipeline(ada.labId);
        await pipelines.setStatus(pipeline.id, 'waiting');
        const paused = await request(ctx.app, pipelineRoutes.pause, { as: ada.researcherId, params: { id: pipeline.id } });
        const resumed = await request(ctx.app, pipelineRoutes.resume, { as: ada.researcherId, params: { id: pipeline.id } });

        expect(paused.data().status).toBe('paused');
        expect(resumed.data().status).toBe('waiting');
        expectError(await request(ctx.app, pipelineRoutes.pause, { as: grace.researcherId, params: { id: pipeline.id } }), 404, 'Pipeline::NotFound');
        expectError(await request(ctx.app, pipelineRoutes.resume, { params: { id: pipeline.id } }), 401, 'Auth::Unauthorized');
    });

    it('will not pause a finished pipeline', async () => {
        const pipeline = await aPipeline(ada.labId);
        for(let step = 0; step < pipeline.stages.length; step++) await pipelines.advanceStage(pipeline.id);

        expectError(await request(ctx.app, pipelineRoutes.pause, { as: ada.researcherId, params: { id: pipeline.id } }), 409, 'Pipeline::Finished');
    });

    it('removes a pipeline with everything in it', async () => {
        const pipeline = await aPipeline(ada.labId);
        expectError(await request(ctx.app, pipelineRoutes.remove, { as: grace.researcherId, params: { id: pipeline.id } }), 404, 'Pipeline::NotFound');
        expectError(await request(ctx.app, pipelineRoutes.remove, { params: { id: pipeline.id } }), 401, 'Auth::Unauthorized');
        const removed = heard('pipeline.removed');

        expect((await request(ctx.app, pipelineRoutes.remove, { as: ada.researcherId, params: { id: pipeline.id } })).status).toBe(204);
        expectError(await request(ctx.app, pipelineRoutes.read, { as: ada.researcherId, params: { id: pipeline.id } }), 404, 'Pipeline::NotFound');
        await eventBus.settled();
        expect(removed).toEqual([{ labId: ada.labId, pipelineId: pipeline.id }]);
    });

    it('advances through the stages and finishes after the last', async () => {
        const pipeline = await aPipeline(ada.labId);
        const next = await pipelines.advanceStage(pipeline.id);
        expect(next.stages.slice(0, 2).map((stage) => stage.state)).toEqual(['done', 'active']);
        for(let step = 1; step < pipeline.stages.length; step++) await pipelines.advanceStage(pipeline.id);
        const done = await pipelines.read(ada.labId, pipeline.id);

        expect(done.status).toBe('done');
        expect(done.stages.every((stage) => stage.state === 'done')).toBe(true);
        await expect(pipelines.advanceStage(pipeline.id)).rejects.toThrow('Pipeline::Finished');
    });

    it('adds spend to the pipeline and to the agent that spent it', async () => {
        const pipeline = await aPipeline(ada.labId);
        const [orchestrator] = (await request(ctx.app, agentRoutes.list, { as: ada.researcherId, params: { id: pipeline.id } })).data();
        await pipelines.addSpend(pipeline.id, { agentId: orchestrator.id, tokens: 1_200, costUsd: 0.5, computeHours: 0 });
        const spent = await pipelines.addSpend(pipeline.id, { agentId: null, tokens: 800, costUsd: 0.25, computeHours: 2 });
        const [after] = (await request(ctx.app, agentRoutes.list, { as: ada.researcherId, params: { id: pipeline.id } })).data();

        expect(spent.spend).toEqual({ tokens: 2_000, costUsd: 0.75, computeHours: 2 });
        expect(after.tokens).toBe(1_200);
    });

    it('sends every change of a pipeline to its lab\'s room', async () => {
        const frames = heard('live.frame');
        const pipeline = await aPipeline(ada.labId);
        await pipelines.setLanes(pipeline.id, ['', 'Literature']);
        await eventBus.settled();
        const changes = frames.filter((frame: RoomFrame) => frame.type === 'pipeline.changed');

        expect(changes.map((frame) => frame.room)).toEqual([`lab:${ada.labId}`, `lab:${ada.labId}`]);
        expect(changes.at(-1)?.data).toMatchObject({ id: pipeline.id, lanes: ['', 'Literature'] });
    });
});
