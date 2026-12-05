import { recordUsage } from '@/modules/analytics/services/usage';
import { ExecListener, runnerExecs } from '@/modules/clusters/services/runner-execs';
import Terminal from '@/modules/terminals/models/Terminal';
import { Ending, endTerminal, refuseTerminal } from '@/modules/terminals/services/endings';
import { publish } from '@/modules/terminals/services/feed';
import { TerminalLog } from '@/modules/terminals/services/terminal-log';
import { viewOf } from '@/modules/terminals/services/terminals';
import Workspace from '@/modules/workspaces/models/Workspace';
import { findOrThrow } from '@pollium/readable/database/queries';
import { CommandResult, RunCommand } from '@science/contracts/terminals/domain';
import { WorkspaceErrors } from '@science/contracts/workspaces/errors';

const HOUR_MS = 3_600_000;

const openTerminal = async (labId: string, workspace: Workspace, input: RunCommand): Promise<Terminal> => {
    const { pipelineId, agentId, title, cwd, command } = input;
    const terminal = await Terminal.create({ labId, workspaceId: workspace.id, pipelineId, agentId, title, cwd, command, state: 'running', exitCode: null, startedAt: new Date() }).save();
    await publish(labId, 'terminal.opened', viewOf(terminal, []));

    return terminal;
};

const execute = async (workspace: Workspace, terminal: Terminal, input: RunCommand, log: TerminalLog): Promise<Ending> => {
    const { promise, resolve } = Promise.withResolvers<Ending>();
    const { id: workspaceId, path: directory, image, cpuLimit, memoryGb, clusterId } = workspace;
    const { command, cwd, env, timeoutMs } = input;
    const listener: ExecListener = {
        output: (frame) => log.append(frame.stream, frame.bytes),
        exit: (exitCode, end) => resolve({ exitCode, end })
    };
    try{
        await runnerExecs.start(clusterId, { workspaceId, directory, image, cpuLimit, memoryGb, execId: terminal.id, command, cwd, env, timeoutMs }, listener);
    }catch(cause: unknown){
        await refuseTerminal(terminal, log, cause);
        throw cause;
    }

    return promise;
};

export const runCommand = async (labId: string, input: RunCommand): Promise<CommandResult> => {
    const workspace = await findOrThrow(Workspace, { id: input.workspaceId, labId }, WorkspaceErrors.NotFound);
    const terminal = await openTerminal(labId, workspace, input);
    const log = new TerminalLog(terminal, 0);
    const ending = await execute(workspace, terminal, input, log);
    await endTerminal(terminal, log, ending);
    await recordUsage(labId, 'compute', (Date.now() - terminal.startedAt.getTime()) / HOUR_MS, input.pipelineId);

    return { terminalId: terminal.id, exitCode: ending.exitCode, end: ending.end, output: log.tail() };
};
