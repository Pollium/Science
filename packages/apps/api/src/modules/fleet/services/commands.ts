import Terminal from '@/modules/terminals/models/Terminal';
import { detachCommand, inContainer, runCommand, startCommand } from '@/modules/terminals/services/run-command';
import { CommandEnd, CommandResult as TerminalResult } from '@science/contracts/terminals/domain';

export interface CommandRun{
    workspaceId: string;
    pipelineId: string;
    agentId: string;
    title: string;
    command: string;
    cwd: string;
    timeoutMs: number;
}

export interface CommandResult{
    exitCode: number | null;
    end: CommandEnd;
    tail: string;
}

export interface StartedRun{
    terminalId: string;
    ending: Promise<CommandResult>;
}

export interface RunningRun{
    terminalId: string;
    startedAt: Date;
}

export interface CommandRunner{
    runCommand: (labId: string, run: CommandRun) => Promise<CommandResult>;
    startCommand: (labId: string, run: CommandRun) => Promise<StartedRun>;
    detach: (terminalId: string) => Promise<void>;
    runningOf: (run: CommandRun) => Promise<RunningRun | null>;
}

const STOPPED: Record<Exclude<CommandEnd, 'exit'>, string> = {
    timeout: 'was stopped at its time limit',
    output: 'was stopped because its output passed the cap',
    killed: 'was killed',
    offline: 'stopped when its machine went offline'
};

export const endingOf = ({ exitCode, end }: Pick<CommandResult, 'exitCode' | 'end'>): string => end === 'exit' ? `exited with ${exitCode ?? 'no code'}` : STOPPED[end];

const resultOf = ({ exitCode, end, output }: TerminalResult): CommandResult => ({ exitCode, end, tail: output });

export const commandRunner: CommandRunner = {
    runCommand: async (labId, run) => resultOf(await runCommand(labId, { ...run, env: {} })),
    startCommand: async (labId, run) => {
        const { terminalId, ending } = await startCommand(labId, { ...run, env: {} });

        return { terminalId, ending: ending.then(resultOf) };
    },
    detach: detachCommand,
    runningOf: async ({ workspaceId, agentId, command, cwd }) => {
        const terminal = await Terminal.findOne({ where: { workspaceId, agentId, command, cwd: inContainer(cwd), state: 'running' }, order: { startedAt: 'DESC' } });

        return terminal === null ? null : { terminalId: terminal.id, startedAt: terminal.startedAt };
    }
};
