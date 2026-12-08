import { runnerExecs } from '@/modules/clusters/services/runner-execs';
import Terminal from '@/modules/terminals/models/Terminal';
import TerminalLine from '@/modules/terminals/models/TerminalLine';
import { publish } from '@/modules/terminals/services/feed';
import { TerminalLog } from '@/modules/terminals/services/terminal-log';
import { CommandEnd, TerminalLine as Line, TerminalState } from '@science/contracts/terminals/domain';
import { In, LessThan } from 'typeorm';

export interface Ending{
    exitCode: number | null;
    end: CommandEnd;
}

interface Closing{
    state: TerminalState;
    exitCode: number | null;
    line: Line;
}

const SECOND_MS = 1_000;
const STARTING_MS = 60_000;
const ORPHAN_MS = 600_000;
const LOST: Line = { text: 'The machine no longer runs this command, so Science could not follow it to its end', tone: 'warn' };
const MINUTE_SECONDS = 60;
const HOUR_MINUTES = 60;

const durationOf = (elapsedMs: number): string => {
    const seconds = Math.floor(elapsedMs / SECOND_MS);
    if(seconds < MINUTE_SECONDS) return `${seconds}s`;
    const minutes = Math.floor(seconds / MINUTE_SECONDS);
    if(minutes < HOUR_MINUTES) return `${minutes}m`;

    return `${Math.floor(minutes / HOUR_MINUTES)}h ${String(minutes % HOUR_MINUTES).padStart(2, '0')}m`;
};

export const endLineOf = ({ exitCode, end }: Ending, elapsedMs: number): Line => {
    if(end === 'timeout') return { text: `Stopped at the time limit, after ${durationOf(elapsedMs)}`, tone: 'warn' };
    if(end === 'output') return { text: 'Stopped because the output passed the machine\'s limit', tone: 'warn' };
    if(end === 'offline') return { text: 'The machine went offline and stopped the command', tone: 'warn' };
    if(end === 'killed') return { text: 'Stopped', tone: 'muted' };
    const after = elapsedMs < MINUTE_SECONDS * SECOND_MS ? '' : ` after ${durationOf(elapsedMs)}`;

    return { text: `Process exited with code ${exitCode}${after}`, tone: 'muted' };
};

const stateOf = ({ exitCode, end }: Ending): TerminalState => end === 'exit' && exitCode === 0 ? 'finished' : 'failed';

const closeTerminal = async (terminal: Terminal, log: TerminalLog, { state, exitCode, line }: Closing) => {
    await log.close([line]);
    await Terminal.update({ id: terminal.id }, { state, exitCode });
    await publish(terminal.labId, 'terminal.ended', { id: terminal.id, pipelineId: terminal.pipelineId, state, exitCode });
};

export const endTerminal = (terminal: Terminal, log: TerminalLog, ending: Ending) => closeTerminal(terminal, log, {
    state: stateOf(ending),
    exitCode: ending.exitCode,
    line: endLineOf(ending, Date.now() - terminal.startedAt.getTime())
});

export const refuseTerminal = (terminal: Terminal, log: TerminalLog, cause: unknown) => closeTerminal(terminal, log, {
    state: 'failed',
    exitCode: null,
    line: { text: `The machine could not start the command (${cause instanceof Error ? cause.message : String(cause)})`, tone: 'error' }
});

const nextSeqOf = async (terminal: Terminal): Promise<number> => {
    const last = await TerminalLine.findOne({ where: { terminalId: terminal.id }, order: { seq: 'DESC' } });

    return last === null ? 0 : last.seq + 1;
};

export const closeLost = async (terminal: Terminal) => {
    await closeTerminal(terminal, new TerminalLog(terminal, await nextSeqOf(terminal)), { state: 'failed', exitCode: null, line: LOST });
};

export const closeLostTerminals = async (pipelineIds: string[], graceMs = ORPHAN_MS) => {
    runnerExecs.endOrphans(graceMs);
    if(pipelineIds.length === 0 || process.uptime() * SECOND_MS < graceMs) return;
    const running = await Terminal.findBy({ pipelineId: In(pipelineIds), state: 'running', startedAt: LessThan(new Date(Date.now() - STARTING_MS)) });
    for(const terminal of running.filter((each) => !runnerExecs.isWatching(each.id))) await closeLost(terminal);
};
