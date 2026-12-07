import { aChat } from '@/modules/chats/tests/fixtures';
import Member from '@/modules/labs/models/Member';
import Researcher from '@/modules/labs/models/Researcher';
import PipelineModel from '@/modules/pipelines/models/Pipeline';
import { RoomFrame } from '@/modules/pipelines/services/live';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { NEW_PIPELINE, Signed, aCluster, aLab, aPipeline, newPipelineFor } from '@/modules/pipelines/tests/fixtures';
import { heard } from '@/modules/pipelines/tests/heard';
import ProjectImport from '@/modules/projects/models/ProjectImport';
import { REVTEX_MAIN, text, uploaded, zipOf } from '@/modules/projects/tests/archives';
import { eventBus } from '@pollium/readable/events/EventBus';
import { expectError, request } from '@pollium/readable/testing/request';
import { agentRoutes } from '@science/contracts/agents/routes';
import { literatureRoutes } from '@science/contracts/literature/routes';
import { CreatePipelineInput } from '@science/contracts/pipelines/domain';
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
        const upload = (await uploaded(ctx.app, ada.researcherId, zipOf({ 'main.tex': text(REVTEX_MAIN), 'refs.bib': text('@article{a, title={A}}') }), 'wre-manuscript.zip')).data();
        const res = await request(ctx.app, pipelineRoutes.create, { as: ada.researcherId, body: { ...await newPipelineFor(ada.labId), kind: 'revision', projectId: upload.id } });

        expect(res.data().templateId).toBe('revtex');
        expect(res.data().project).toEqual({ name: 'wre-manuscript', mainFile: 'main.tex', files: ['paper/main.tex', 'paper/refs.bib'] });
        expect((await ProjectImport.findOneByOrFail({ id: upload.id })).pipelineId).toBe(res.data().id);
    });

    it('starts a revision only from a project of the caller\'s lab that no other pipeline took', async () => {
        const upload = (await uploaded(ctx.app, ada.researcherId, zipOf({ 'main.tex': text(REVTEX_MAIN) }), 'paper.zip')).data();
        const theirs: CreatePipelineInput = { ...await newPipelineFor(grace.labId), kind: 'revision', projectId: upload.id };
        const ours: CreatePipelineInput = { ...await newPipelineFor(ada.labId), kind: 'revision', projectId: upload.id };

        expectError(await request(ctx.app, pipelineRoutes.create, { as: grace.researcherId, body: theirs }), 404, 'Project::NotFound');
        expect((await request(ctx.app, pipelineRoutes.create, { as: ada.researcherId, body: ours })).status).toBe(201);
        expectError(await request(ctx.app, pipelineRoutes.create, { as: ada.researcherId, body: ours }), 404, 'Project::NotFound');
        expect(await PipelineModel.countBy({ labId: ada.labId })).toBe(1);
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

    it('keeps the chat it starts from, and refuses a chat of anyone else, in the lab or outside it', async () => {
        const body = await newPipelineFor(ada.labId);
        const colleague = await Researcher.create({ email: 'lin@lab.test', name: 'Lin' }).save();
        await Member.create({ labId: ada.labId, researcherId: colleague.id, role: 'researcher' }).save();
        const mine = await aChat(ada, []);
        const colleagues = await aChat({ labId: ada.labId, researcherId: colleague.id }, []);
        const theirs = await aChat(grace, []);

        expectError(await request(ctx.app, pipelineRoutes.create, { as: ada.researcherId, body: { ...body, chatId: colleagues.id } }), 404, 'Chat::NotFound');
        expectError(await request(ctx.app, pipelineRoutes.create, { as: ada.researcherId, body: { ...body, chatId: theirs.id } }), 404, 'Chat::NotFound');
        expect(await PipelineModel.countBy({ labId: ada.labId })).toBe(0);
        const res = await request(ctx.app, pipelineRoutes.create, { as: ada.researcherId, body: { ...body, chatId: mine.id } });

        expect(res.status).toBe(201);
        expect((await PipelineModel.findOneByOrFail({ id: res.data().id })).chatId).toBe(mine.id);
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

    it('turns autopilot on and off, and tells the fleet only when it turns on', async () => {
        const pipeline = await aPipeline(ada.labId);
        const engaged = heard('pipeline.autopiloted');
        const target = { as: ada.researcherId, params: { id: pipeline.id } };
        const on = await request(ctx.app, pipelineRoutes.autopilot, { ...target, body: { autopilot: true } });
        const again = await request(ctx.app, pipelineRoutes.autopilot, { ...target, body: { autopilot: true } });
        const off = await request(ctx.app, pipelineRoutes.autopilot, { ...target, body: { autopilot: false } });
        await eventBus.settled();

        expect([on, again, off].map((res) => res.data().autopilot)).toEqual([true, true, false]);
        expect(engaged).toEqual([{ labId: ada.labId, pipelineId: pipeline.id }]);
        expectError(await request(ctx.app, pipelineRoutes.autopilot, { as: grace.researcherId, params: { id: pipeline.id }, body: { autopilot: true } }), 404, 'Pipeline::NotFound');
        expectError(await request(ctx.app, pipelineRoutes.autopilot, { params: { id: pipeline.id }, body: { autopilot: true } }), 401, 'Auth::Unauthorized');
    });

    it('starts on autopilot only when asked to', async () => {
        const manual = await pipelines.create(ada.labId, ada.researcherId, await newPipelineFor(ada.labId));
        const automatic = await pipelines.create(ada.labId, ada.researcherId, { ...await newPipelineFor(ada.labId), autopilot: true });

        expect([manual.autopilot, automatic.autopilot]).toEqual([false, true]);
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
