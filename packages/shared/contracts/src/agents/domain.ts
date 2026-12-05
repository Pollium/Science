export const RESEARCHER = 'researcher';

export type AgentRole =
    | 'orchestrator'
    | 'lead'
    | 'surveyor'
    | 'novelty'
    | 'methodologist'
    | 'environment'
    | 'experimenter'
    | 'analyst'
    | 'figures'
    | 'writer'
    | 'editor'
    | 'reviewer'
    | 'citations';

export type AgentStatus = 'working' | 'waiting' | 'blocked' | 'idle' | 'planned' | 'done';

export interface Agent{
    id: string;
    pipelineId: string;
    role: AgentRole;
    name: string;
    model: string;
    status: AgentStatus;
    task: string;
    tokens: number;
    lane: number;
    row: number;
}

export type MessageKind = 'finding' | 'question' | 'objection' | 'handoff' | 'artifact' | 'note';

export interface AgentMessage{
    id: string;
    pipelineId: string;
    fromId: string;
    toId: string;
    kind: MessageKind;
    body: string;
    at: string;
}

export interface SendMessageInput{
    toId: string;
    body: string;
}
