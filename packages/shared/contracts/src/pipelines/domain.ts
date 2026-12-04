export type PipelineKind = 'frontier' | 'methods' | 'revision';

export type PipelineStatus = 'running' | 'waiting' | 'review' | 'paused' | 'done';

export type StageId = 'survey' | 'gap' | 'plan' | 'run' | 'write' | 'critique' | 'review';

export type StageState = 'done' | 'active' | 'next';

export interface Stage{
    id: StageId;
    state: StageState;
}

export interface Spend{
    tokens: number;
    costUsd: number;
    computeHours: number;
}

export interface Pipeline{
    id: string;
    kind: PipelineKind;
    title: string;
    question: string;
    area: string;
    status: PipelineStatus;
    stages: Stage[];
    templateId: string;
    clusterId: string;
    gatewayId: string;
    workspaceId: string;
    seedIds: string[];
    spend: Spend;
    color: string;
    createdAt: string;
    updatedAt: string;
}
