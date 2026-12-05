import { PipelineKind } from '../pipelines/domain';

export type ChatRole = 'researcher' | 'lead';

export type TurnState = 'searching' | 'writing' | 'done' | 'failed';

export interface ChatFile{
    name: string;
    size: number;
    text: string;
}

export interface ChatSource{
    url: string;
    title: string;
}

export interface ChatSearch{
    query: string;
    sources: ChatSource[];
}

export interface ChatTurn{
    id: string;
    role: ChatRole;
    text: string;
    files: ChatFile[];
    search: ChatSearch | null;
    state: TurnState;
    at: string;
}

export interface PipelineDraft{
    kind: PipelineKind;
    title: string;
    area: string;
    question: string;
    seeds: string[];
}

export interface Chat{
    id: string;
    title: string;
    model: string;
    turns: ChatTurn[];
    draft: PipelineDraft | null;
    createdAt: string;
}
