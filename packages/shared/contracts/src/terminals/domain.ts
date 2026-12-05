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
