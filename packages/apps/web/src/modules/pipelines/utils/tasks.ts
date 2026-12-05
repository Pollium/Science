import { PipelineTask, TaskEvent } from '@science/contracts/tasks/domain';

export const applyTasks = (tasks: PipelineTask[], events: TaskEvent[]): PipelineTask[] => events.reduce((current, event) => {
    if(event.kind === 'add') return [...current, event.task];

    return current.map((task) => task.id === event.taskId ? { ...task, state: event.state, ownerId: event.ownerId } : task);
}, tasks);
