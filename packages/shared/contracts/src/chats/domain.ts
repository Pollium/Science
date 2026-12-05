import { PipelineKind } from '../pipelines/domain';

export type ChatRole = 'researcher' | 'lead';

export type TurnState = 'working' | 'writing' | 'done' | 'failed';

export type ChatIntent = PipelineKind;

export type ChatTool = 'literature_search' | 'pipelines_list' | 'pipeline_read' | 'clusters_list' | 'templates_list';

export type ToolState = 'running' | 'done' | 'failed';

export interface ChatFile{
    name: string;
    size: number;
    text: string;
}

export interface ChatSource{
    url: string;
    title: string;
}

export interface ToolActivity{
    id: string;
    tool: ChatTool;
    subject: string;
    state: ToolState;
    sources: ChatSource[];
}

export type WorkStep =
    | { kind: 'note'; text: string }
    | { kind: 'tools'; activities: ToolActivity[] };

export interface ChatTurn{
    id: string;
    role: ChatRole;
    text: string;
    files: ChatFile[];
    intent: ChatIntent | null;
    work: WorkStep[];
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

export interface ChatSummary{
    id: string;
    title: string;
    createdAt: string;
}

export interface TurnInput{
    text: string;
    files: ChatFile[];
    intent: ChatIntent | null;
}

export interface StartChatInput extends TurnInput{
    model: string;
}

export interface RenameChatInput{
    title: string;
}

export interface ChatModelInput{
    model: string;
}
