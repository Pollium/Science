import { ExitCause } from '../runner/domain';

export type TerminalState = 'running' | 'idle' | 'finished' | 'failed';

export type LineTone = 'plain' | 'muted' | 'warn' | 'error' | 'ok';

export interface TerminalLine{
    text: string;
    tone: LineTone;
}

export interface Terminal{
    id: string;
    pipelineId: string;
    agentId: string;
    title: string;
    cwd: string;
    command: string;
    state: TerminalState;
    exitCode: number | null;
    startedAt: string;
    lines: TerminalLine[];
}

export type CommandEnd = ExitCause | 'offline';

export interface RunCommand{
    workspaceId: string;
    pipelineId: string;
    agentId: string;
    title: string;
    command: string;
    cwd: string;
    env: Record<string, string>;
    timeoutMs: number;
}

export interface CommandResult{
    terminalId: string;
    exitCode: number | null;
    end: CommandEnd;
    output: string;
}

export interface TerminalLines{
    id: string;
    pipelineId: string;
    lines: TerminalLine[];
}

export interface TerminalEnded{
    id: string;
    pipelineId: string;
    state: TerminalState;
    exitCode: number | null;
}

export interface PipelineWatch{
    pipelineId: string;
}
