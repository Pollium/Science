import { recordUsage } from '@/modules/analytics/services/usage';
import { ExecListener, runnerExecs } from '@/modules/clusters/services/runner-execs';
import Terminal from '@/modules/terminals/models/Terminal';
import TerminalLine from '@/modules/terminals/models/TerminalLine';
import { Ending, closeLost, endTerminal, refuseTerminal } from '@/modules/terminals/services/endings';
import { publish } from '@/modules/terminals/services/feed';
import { TerminalLog } from '@/modules/terminals/services/terminal-log';
import { viewOf } from '@/modules/terminals/services/terminals';
import Workspace from '@/modules/workspaces/models/Workspace';
import { specOf } from '@/modules/workspaces/services/workspaces';
import { eventBus } from '@pollium/readable/events/EventBus';
import { Connection } from '@pollium/readable/gateway/Connection';
import { findOrThrow } from '@pollium/readable/database/queries';
import { RunningExecs } from '@science/contracts/runner/domain';
import { CommandEnd, CommandResult, RunCommand } from '@science/contracts/terminals/domain';
import { WorkspaceErrors } from '@science/contracts/workspaces/errors';
import { In } from 'typeorm';
import { posix } from 'node:path';

export interface CommandEnded{
    terminalId: string;
    labId: string;
    pipelineId: string;
    agentId: string;
    title: string;
    exitCode: number | null;
    end: CommandEnd;
    output: string;
    hours: number;
    isDetached: boolean;
}

export interface StartedCommand{
    terminalId: string;
    ending: Promise<CommandResult>;
}

declare global{
    interface EventMap{
        'command.ended': CommandEnded;
    }
}

const HOUR_MS = 3_600_000;
const CONTAINER_ROOT = '/workspace';

export const inContainer = (cwd: string): string => posix.resolve(CONTAINER_ROOT, cwd);

const openTerminal = async (labId: string, workspace: Workspace, input: RunCommand): Promise<Terminal> => {
    const { pipelineId, agentId, title, cwd, command } = input;
    const terminal = await Terminal.create({ labId, workspaceId: workspace.id, pipelineId, agentId, title, cwd: inContainer(cwd), command, state: 'running', exitCode: null, isDetached: false, startedAt: new Date() }).save();
    await publish(labId, 'terminal.opened', viewOf(terminal, []));

    return terminal;
};

const listenerOf = (log: TerminalLog, done: (ending: Ending) => void): ExecListener => ({
    output: (frame) => log.append(frame.stream, frame.bytes),
    exit: (exitCode, end) => done({ exitCode, end })
});

const settle = async (terminal: Terminal, log: TerminalLog, ending: Ending): Promise<CommandResult> => {
    await endTerminal(terminal, log, ending);
    const hours = (Date.now() - terminal.startedAt.getTime()) / HOUR_MS;
    await recordUsage(terminal.labId, 'compute', hours, terminal.pipelineId);
    const output = log.tail();
    const { isDetached } = await Terminal.findOneByOrFail({ id: terminal.id });
    const { id: terminalId, labId, pipelineId, agentId, title } = terminal;
    eventBus.emit('command.ended', { terminalId, labId, pipelineId, agentId, title, ...ending, output, hours, isDetached });

    return { terminalId, exitCode: ending.exitCode, end: ending.end, output };
};

export const startCommand = async (labId: string, input: RunCommand): Promise<StartedCommand> => {
    const workspace = await findOrThrow(Workspace, { id: input.workspaceId, labId }, WorkspaceErrors.NotFound);
    const terminal = await openTerminal(labId, workspace, input);
    const log = new TerminalLog(terminal, 0);
    const { promise, resolve } = Promise.withResolvers<Ending>();
    const { command, cwd, env, timeoutMs } = input;
    try{
        await runnerExecs.start(workspace.clusterId, { ...specOf(workspace), execId: terminal.id, command, cwd: inContainer(cwd), env, timeoutMs }, listenerOf(log, resolve));
    }catch(cause: unknown){
        await refuseTerminal(terminal, log, cause);
        throw cause;
    }

    return { terminalId: terminal.id, ending: promise.then((ending) => settle(terminal, log, ending)) };
};

export const runCommand = async (labId: string, input: RunCommand): Promise<CommandResult> => (await startCommand(labId, input)).ending;

export const detachCommand = async (terminalId: string) => {
    await Terminal.update({ id: terminalId }, { isDetached: true });
};

const nextSeqOf = async (terminalId: string): Promise<number> => {
    const last = await TerminalLine.findOne({ where: { terminalId }, order: { seq: 'DESC' } });

    return last === null ? 0 : last.seq + 1;
};

const adopt = async (connection: Connection, clusterId: string, terminal: Terminal) => {
    await detachCommand(terminal.id);
    const log = new TerminalLog(terminal, await nextSeqOf(terminal.id));
    runnerExecs.adopt(terminal.id, clusterId, connection, listenerOf(log, (ending) => void settle(terminal, log, ending)));
};

export const reattachCommands = async (connection: Connection, clusterIds: string[], { execIds, ended }: RunningExecs) => {
    const alive = new Set([...execIds, ...ended.map((exit) => exit.execId)]);
    runnerExecs.rebind(connection, clusterIds, [...alive]);
    const workspaces = await Workspace.findBy({ clusterId: In(clusterIds) });
    const clusterOf = new Map(workspaces.map((workspace) => [workspace.id, workspace.clusterId]));
    const running = await Terminal.findBy({ workspaceId: In([...clusterOf.keys()]), state: 'running' });
    for(const terminal of running.filter((each) => !runnerExecs.isWatching(each.id))){
        const clusterId = clusterOf.get(terminal.workspaceId);
        if(clusterId !== undefined && alive.has(terminal.id)) await adopt(connection, clusterId, terminal);
        else await closeLost(terminal);
    }
    runnerExecs.endReported(clusterIds, ended);
};
