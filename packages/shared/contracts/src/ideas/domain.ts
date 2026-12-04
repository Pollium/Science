import { PipelineKind } from '../pipelines/domain';

export type IdeaRole = 'researcher' | 'lead';

export type TurnState = 'searching' | 'writing' | 'done' | 'failed';

export interface IdeaFile{
    name: string;
    size: number;
    text: string;
}

export interface IdeaSource{
    url: string;
    title: string;
}

export interface IdeaSearch{
    query: string;
    sources: IdeaSource[];
}

export interface IdeaTurn{
    id: string;
    role: IdeaRole;
    text: string;
    files: IdeaFile[];
    search: IdeaSearch | null;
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

export interface Idea{
    id: string;
    title: string;
    model: string;
    turns: IdeaTurn[];
    draft: PipelineDraft | null;
    createdAt: string;
}
