import { agentOf } from '@/modules/agents/services/agents';
import { toPipeline } from '@/modules/pipelines/services/live';
import { ownedPipeline } from '@/modules/pipelines/services/owned';
import PipelineTaskModel from '@/modules/tasks/models/PipelineTask';
import { findOrThrow, nextPosition } from '@pollium/readable/database/queries';
import { eventBus } from '@pollium/readable/events/EventBus';
import { parseId } from '@pollium/readable/http/params';
import { RESEARCHER } from '@science/contracts/agents/domain';
import { AddTaskInput, PipelineTask, TaskState } from '@science/contracts/tasks/domain';
import { TaskErrors } from '@science/contracts/tasks/errors';

export interface NewTask{
    title: string;
    state: TaskState;
    ownerId: string | null;
    addedById: string;
    note: string;
}

export interface TaskMove{
    state: TaskState;
    ownerId: string | null;
    note: string;
}

export interface TaskRequested{
    labId: string;
    pipelineId: string;
    taskId: string;
    ownerId: string | null;
}

declare global{
    interface EventMap{
        'task.requested': TaskRequested;
    }
}

const toTask = (task: PipelineTaskModel): PipelineTask => ({
    id: task.id,
    pipelineId: task.pipelineId,
    title: task.title,
    state: task.state,
    ownerId: task.ownerId,
    addedById: task.addedById,
    addedAt: task.addedAt.toISOString(),
    note: task.note
});

export default class TaskService{
    async listOf(labId: string, pipelineId: string): Promise<PipelineTask[]>{
        await ownedPipeline(labId, pipelineId);
        const tasks = await PipelineTaskModel.find({ where: { pipelineId }, order: { position: 'ASC' } });

        return tasks.map(toTask);
    }

    async request(labId: string, pipelineId: string, input: AddTaskInput): Promise<PipelineTask>{
        await ownedPipeline(labId, pipelineId);
        const ownerId = input.ownerId === null ? null : (await agentOf(pipelineId, parseId(input.ownerId))).id;
        const task = await this.add(pipelineId, { title: input.title, state: 'pending', ownerId, addedById: RESEARCHER, note: '' });
        eventBus.emit('task.requested', { labId, pipelineId, taskId: task.id, ownerId });

        return task;
    }

    async add(pipelineId: string, input: NewTask): Promise<PipelineTask>{
        const title = input.title.trim();
        if(title === '') throw TaskErrors.Untitled();
        const position = await nextPosition(PipelineTaskModel, { pipelineId });
        const task = toTask(await PipelineTaskModel.create({ pipelineId, ...input, title, addedAt: new Date(), position }).save());
        toPipeline(pipelineId, 'task.changed', { kind: 'add', task });

        return task;
    }

    async move(taskId: string, move: TaskMove): Promise<PipelineTask>{
        const model = await findOrThrow(PipelineTaskModel, { id: taskId }, TaskErrors.NotFound);
        const task = toTask(await Object.assign(model, move).save());
        toPipeline(task.pipelineId, 'task.changed', { kind: 'move', pipelineId: task.pipelineId, taskId, ...move });

        return task;
    }
}
