import { runCommand } from '@/modules/terminals/services/run-command';
import { CommandEnd } from '@science/contracts/terminals/domain';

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

export interface CommandRunner{
    runCommand: (labId: string, run: CommandRun) => Promise<CommandResult>;
}

const STOPPED: Record<Exclude<CommandEnd, 'exit'>, string> = {
    timeout: 'was stopped at its time limit',
    output: 'was stopped because its output passed the cap',
    killed: 'was killed',
    offline: 'stopped when its machine went offline'
};

export const endingOf = ({ exitCode, end }: CommandResult): string => end === 'exit' ? `exited with ${exitCode ?? 'no code'}` : STOPPED[end];

export const commandRunner: CommandRunner = {
    runCommand: async (labId, run) => {
        const { exitCode, end, output } = await runCommand(labId, { ...run, env: {} });

        return { exitCode, end, tail: output };
    }
};
