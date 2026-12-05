import AgentService from '@/modules/agents/services/agents';
import { Signed, aLab, aPipeline } from '@/modules/pipelines/tests/fixtures';
import { heard } from '@/modules/pipelines/tests/heard';
import TaskService from '@/modules/tasks/services/tasks';
import { eventBus } from '@pollium/readable/events/EventBus';
import { expectError, request } from '@pollium/readable/testing/request';
import { Agent, RESEARCHER } from '@science/contracts/agents/domain';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { taskRoutes } from '@science/contracts/tasks/routes';
import { useApp } from '@tests/app';
import { beforeEach, describe, expect, it } from 'vitest';

describe('tasks', () => {
    const ctx = useApp();
    const tasks = new TaskService();
    let ada: Signed;
    let grace: Signed;
    let pipeline: Pipeline;
    let orchestrator: Agent;

    beforeEach(async () => {
        ada = await aLab('ada@lab.test');
        grace = await aLab('grace@lab.test');
        pipeline = await aPipeline(ada.labId);
        [orchestrator] = await new AgentService().listOf(ada.labId, pipeline.id);
    });

    it('lists the tasks in the order they were added', async () => {
        await tasks.add(pipeline.id, { title: 'Read the seed papers', state: 'done', ownerId: null, addedById: orchestrator.id, note: '' });
        await tasks.add(pipeline.id, { title: 'Search for learned classifiers', state: 'pending', ownerId: null, addedById: orchestrator.id, note: '' });
        const res = await request(ctx.app, taskRoutes.list, { as: ada.researcherId, params: { id: pipeline.id } });

        expect(res.data().map((task) => task.title)).toEqual(['Read the seed papers', 'Search for learned classifiers']);
        expectError(await request(ctx.app, taskRoutes.list, { as: grace.researcherId, params: { id: pipeline.id } }), 404, 'Pipeline::NotFound');
        expectError(await request(ctx.app, taskRoutes.list, { params: { id: pipeline.id } }), 401, 'Auth::Unauthorized');
    });

    it('adds the researcher\'s task for an agent and tells the fleet', async () => {
        const requested = heard('task.requested');
        const frames = heard('live.frame');
        const res = await request(ctx.app, taskRoutes.add, { as: ada.researcherId, params: { id: pipeline.id }, body: { title: 'Add an Al slab', ownerId: orchestrator.id } });
        await eventBus.settled();

        expect(res.status).toBe(201);
        expect(res.data()).toMatchObject({ title: 'Add an Al slab', state: 'pending', ownerId: orchestrator.id, addedById: RESEARCHER });
        expect(requested).toEqual([{ labId: ada.labId, pipelineId: pipeline.id, taskId: res.data().id, ownerId: orchestrator.id }]);
        expect(frames).toEqual([{ room: `pipeline:${pipeline.id}`, type: 'task.changed', data: { kind: 'add', task: res.data() } }]);
    });

    it('leaves a task without an owner to the orchestrator', async () => {
        const res = await request(ctx.app, taskRoutes.add, { as: ada.researcherId, params: { id: pipeline.id }, body: { title: 'Check figure 1 in one column', ownerId: null } });

        expect(res.data().ownerId).toBeNull();
    });

    it('refuses an untitled task, an owner from elsewhere and a stranger', async () => {
        const other = await aPipeline(ada.labId);
        const [stranger] = await new AgentService().listOf(ada.labId, other.id);

        expectError(await request(ctx.app, taskRoutes.add, { as: ada.researcherId, params: { id: pipeline.id }, body: { title: ' ', ownerId: null } }), 400, 'Task::Untitled');
        expectError(await request(ctx.app, taskRoutes.add, { as: ada.researcherId, params: { id: pipeline.id }, body: { title: 'Run it', ownerId: stranger.id } }), 404, 'Agent::NotFound');
        expectError(await request(ctx.app, taskRoutes.add, { as: grace.researcherId, params: { id: pipeline.id }, body: { title: 'Run it', ownerId: null } }), 404, 'Pipeline::NotFound');
        expectError(await request(ctx.app, taskRoutes.add, { params: { id: pipeline.id }, body: { title: 'Run it', ownerId: null } }), 401, 'Auth::Unauthorized');
    });

    it('moves a task and sends the move with its note', async () => {
        const task = await tasks.add(pipeline.id, { title: 'Run the Cu slab at 0.95 Tm', state: 'active', ownerId: orchestrator.id, addedById: orchestrator.id, note: '' });
        const frames = heard('live.frame');
        const moved = await tasks.move(task.id, { state: 'dropped', ownerId: orchestrator.id, note: 'The slab melted after 1 ns' });
        await eventBus.settled();

        expect(moved).toMatchObject({ state: 'dropped', note: 'The slab melted after 1 ns' });
        expect(frames).toEqual([{ room: `pipeline:${pipeline.id}`, type: 'task.changed', data: { kind: 'move', pipelineId: pipeline.id, taskId: task.id, state: 'dropped', ownerId: orchestrator.id, note: 'The slab melted after 1 ns' } }]);
    });
});
