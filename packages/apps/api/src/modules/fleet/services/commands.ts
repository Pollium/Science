import { FleetErrors } from '@/modules/fleet/contracts/errors';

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
    exitCode: number;
    tail: string;
}

export interface CommandRunner{
    runCommand: (labId: string, run: CommandRun) => Promise<CommandResult>;
}

export const commandRunner: CommandRunner = {
    runCommand: () => Promise.reject(FleetErrors.CommandsUnavailable())
};
