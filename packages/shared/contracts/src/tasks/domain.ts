export type TaskState = 'pending' | 'active' | 'done' | 'dropped';

export interface PipelineTask{
    id: string;
    pipelineId: string;
    title: string;
    state: TaskState;
    ownerId: string | null;
    addedById: string;
    addedAt: string;
    note: string;
}

export type TaskEvent = { kind: 'add'; task: PipelineTask } | { kind: 'move'; taskId: string; state: TaskState; ownerId: string | null };
