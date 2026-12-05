import AgentService from '@/modules/agents/services/agents';
import { Signed, aLab, aPipeline } from '@/modules/pipelines/tests/fixtures';
import { heard } from '@/modules/pipelines/tests/heard';
import { eventBus } from '@pollium/readable/events/EventBus';
import { expectError, request } from '@pollium/readable/testing/request';
import { Agent, RESEARCHER } from '@science/contracts/agents/domain';
import { agentRoutes } from '@science/contracts/agents/routes';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { useApp } from '@tests/app';
import { beforeEach, describe, expect, it } from 'vitest';

describe('agents and their messages', () => {
    const ctx = useApp();
    const agents = new AgentService();
    let ada: Signed;
    let grace: Signed;
    let pipeline: Pipeline;
    let lead: Agent;
    let writer: Agent;

    beforeEach(async () => {
        ada = await aLab('ada@lab.test');
        grace = await aLab('grace@lab.test');
        pipeline = await aPipeline(ada.labId);
        lead = await agents.create(pipeline.id, { role: 'lead', name: 'Lead', model: 'claude-opus-5-5', status: 'working', task: 'Keeping the surveys apart', lane: 1, row: 1 });
        writer = await agents.create(pipeline.id, { role: 'writer', name: 'Writer', model: 'claude-opus-5-5', status: 'planned', task: 'Starts when the first results are in', lane: 2, row: 0 });
    });

    it('lists the fleet in its lanes and rows', async () => {
        const res = await request(ctx.app, agentRoutes.list, { as: ada.researcherId, params: { id: pipeline.id } });

        expect(res.data().map((agent) => [agent.name, agent.lane, agent.row])).toEqual([['Orchestrator', 0, 0], ['Lead', 1, 1], ['Writer', 2, 0]]);
        expectError(await request(ctx.app, agentRoutes.list, { as: grace.researcherId, params: { id: pipeline.id } }), 404, 'Pipeline::NotFound');
        expectError(await request(ctx.app, agentRoutes.list, { params: { id: pipeline.id } }), 401, 'Auth::Unauthorized');
    });

    it('lists the messages oldest first', async () => {
        await agents.post(pipeline.id, { fromId: lead.id, toId: writer.id, kind: 'handoff', body: 'Draft the introduction around the gap.' });
        await agents.post(pipeline.id, { fromId: writer.id, toId: lead.id, kind: 'artifact', body: 'The introduction is in paper/sections/introduction.tex.' });
        const res = await request(ctx.app, agentRoutes.messages, { as: ada.researcherId, params: { id: pipeline.id } });

        expect(res.data().map((message) => message.kind)).toEqual(['handoff', 'artifact']);
        expectError(await request(ctx.app, agentRoutes.messages, { as: grace.researcherId, params: { id: pipeline.id } }), 404, 'Pipeline::NotFound');
        expectError(await request(ctx.app, agentRoutes.messages, { params: { id: pipeline.id } }), 401, 'Auth::Unauthorized');
    });

    it('sends the researcher\'s note to an agent and tells the fleet', async () => {
        const sent = heard('message.sent');
        const frames = heard('live.frame');
        const res = await request(ctx.app, agentRoutes.send, { as: ada.researcherId, params: { id: pipeline.id }, body: { toId: lead.id, body: '  Add Al before you write.  ' } });
        await eventBus.settled();

        expect(res.status).toBe(201);
        expect(res.data()).toMatchObject({ fromId: RESEARCHER, toId: lead.id, kind: 'note', body: 'Add Al before you write.' });
        expect(sent).toEqual([{ labId: ada.labId, pipelineId: pipeline.id, messageId: res.data().id, toId: lead.id }]);
        expect(frames.filter((frame) => frame.type === 'message.posted').map((frame) => frame.room)).toEqual([`pipeline:${pipeline.id}`]);
    });

    it('refuses a note to an agent of another pipeline, an empty one and a stranger', async () => {
        const other = await aPipeline(ada.labId);
        const [stranger] = await agents.listOf(ada.labId, other.id);

        expectError(await request(ctx.app, agentRoutes.send, { as: ada.researcherId, params: { id: pipeline.id }, body: { toId: stranger.id, body: 'Hello' } }), 404, 'Agent::NotFound');
        expectError(await request(ctx.app, agentRoutes.send, { as: ada.researcherId, params: { id: pipeline.id }, body: { toId: lead.id, body: '   ' } }), 400, 'Agent::EmptyMessage');
        expectError(await request(ctx.app, agentRoutes.send, { as: grace.researcherId, params: { id: pipeline.id }, body: { toId: lead.id, body: 'Hello' } }), 404, 'Pipeline::NotFound');
        expectError(await request(ctx.app, agentRoutes.send, { params: { id: pipeline.id }, body: { toId: lead.id, body: 'Hello' } }), 401, 'Auth::Unauthorized');
    });

    it('changes an agent and sends the change to the pipeline\'s room', async () => {
        const frames = heard('live.frame');
        const changed = await agents.setStatus(writer.id, { status: 'working', task: 'Drafting the introduction' });
        await eventBus.settled();

        expect(changed).toMatchObject({ status: 'working', task: 'Drafting the introduction' });
        expect(frames).toEqual([{ room: `pipeline:${pipeline.id}`, type: 'agent.changed', data: changed }]);
    });

    it('lets an agent answer the researcher but not write to an agent elsewhere', async () => {
        const other = await aPipeline(ada.labId);
        const [stranger] = await agents.listOf(ada.labId, other.id);
        const answer = await agents.post(pipeline.id, { fromId: lead.id, toId: RESEARCHER, kind: 'finding', body: 'Al needs about 30 GPU hours.' });

        expect(answer.toId).toBe(RESEARCHER);
        await expect(agents.post(pipeline.id, { fromId: lead.id, toId: stranger.id, kind: 'question', body: 'Are you there?' })).rejects.toThrow('Agent::NotFound');
    });

});
