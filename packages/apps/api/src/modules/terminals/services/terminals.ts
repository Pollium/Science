import { isExecMissing, runnerExecs } from '@/modules/clusters/services/runner-execs';
import Terminal from '@/modules/terminals/models/Terminal';
import TerminalLine from '@/modules/terminals/models/TerminalLine';
import { endTerminal } from '@/modules/terminals/services/endings';
import { KEPT_LINES, TerminalLog } from '@/modules/terminals/services/terminal-log';
import Workspace from '@/modules/workspaces/models/Workspace';
import { findOrThrow } from '@pollium/readable/database/queries';
import { Terminal as TerminalView, TerminalLine as Line } from '@science/contracts/terminals/domain';
import { TerminalErrors } from '@science/contracts/terminals/errors';

export const viewOf = (terminal: Terminal, lines: Line[]): TerminalView => ({
    id: terminal.id,
    pipelineId: terminal.pipelineId,
    agentId: terminal.agentId,
    title: terminal.title,
    cwd: terminal.cwd,
    command: terminal.command,
    state: terminal.state,
    exitCode: terminal.exitCode,
    startedAt: terminal.startedAt.toISOString(),
    lines
});

const linesOf = async (terminalId: string): Promise<Line[]> => {
    const newest = await TerminalLine.find({ where: { terminalId }, order: { seq: 'DESC' }, take: KEPT_LINES });

    return newest.reverse().map(({ text, tone }) => ({ text, tone }));
};

const nextSeqOf = async (terminalId: string): Promise<number> => {
    const last = await TerminalLine.findOne({ where: { terminalId }, order: { seq: 'DESC' } });

    return last === null ? 0 : last.seq + 1;
};

export default class TerminalService{
    async list(labId: string, pipelineId: string): Promise<TerminalView[]>{
        const terminals = await Terminal.find({ where: { labId, pipelineId }, order: { startedAt: 'DESC' } });

        return Promise.all(terminals.map(async (terminal) => viewOf(terminal, await linesOf(terminal.id))));
    }

    async read(labId: string, id: string): Promise<TerminalView>{
        const terminal = await this.#owned(labId, id);

        return viewOf(terminal, await linesOf(terminal.id));
    }

    async kill(labId: string, id: string): Promise<TerminalView>{
        const terminal = await this.#owned(labId, id);
        if(terminal.state === 'running' || terminal.state === 'idle') await this.#stop(terminal);

        return this.read(labId, id);
    }

    async #stop(terminal: Terminal){
        const workspace = await Workspace.findOneByOrFail({ id: terminal.workspaceId });
        try{
            await runnerExecs.kill(workspace.clusterId, terminal.id);
        }catch(error: unknown){
            if(!isExecMissing(error)) throw error;
            await endTerminal(terminal, new TerminalLog(terminal, await nextSeqOf(terminal.id)), { exitCode: null, end: 'killed' });
        }
    }

    #owned(labId: string, id: string): Promise<Terminal>{
        return findOrThrow(Terminal, { id, labId }, TerminalErrors.NotFound);
    }
}
