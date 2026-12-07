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

export interface Limits{
    tokens: number | null;
    spendUsd: number | null;
    gpuHours: number | null;
}

export interface Checkpoints{
    question: boolean;
    everyFigure: boolean;
    draft: boolean;
}

export interface ImportedProject{
    name: string;
    mainFile: string;
    files: string[];
}

export interface Pipeline{
    id: string;
    kind: PipelineKind;
    title: string;
    headline: string;
    question: string;
    area: string;
    status: PipelineStatus;
    stages: Stage[];
    lanes: string[];
    templateId: string | null;
    clusterId: string;
    movingTo: string | null;
    gatewayId: string;
    workspaceId: string | null;
    seedIds: string[];
    spend: Spend;
    limits: Limits;
    checks: Checkpoints;
    autopilot: boolean;
    project: ImportedProject | null;
    createdAt: string;
    updatedAt: string;
}

export interface CreatePipelineInput{
    kind: PipelineKind;
    title: string;
    question: string;
    area: string;
    seeds: string[];
    templateId: string | null;
    clusterId: string;
    gatewayId: string;
    limits: Limits;
    checks: Checkpoints;
    autopilot: boolean;
    projectId: string | null;
    chatId: string | null;
}

export interface AutopilotInput{
    autopilot: boolean;
}

export interface MoveInput{
    clusterId: string;
}

export interface RemovedPipeline{
    id: string;
}
