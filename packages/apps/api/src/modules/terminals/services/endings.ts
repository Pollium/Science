import Terminal from '@/modules/terminals/models/Terminal';
import { publish } from '@/modules/terminals/services/feed';
import { TerminalLog } from '@/modules/terminals/services/terminal-log';
import { CommandEnd, TerminalLine, TerminalState } from '@science/contracts/terminals/domain';

export interface Ending{
    exitCode: number | null;
    end: CommandEnd;
}

interface Closing{
    state: TerminalState;
    exitCode: number | null;
    line: TerminalLine;
}

const SECOND_MS = 1_000;
const MINUTE_SECONDS = 60;
const HOUR_MINUTES = 60;

const durationOf = (elapsedMs: number): string => {
    const seconds = Math.floor(elapsedMs / SECOND_MS);
    if(seconds < MINUTE_SECONDS) return `${seconds}s`;
    const minutes = Math.floor(seconds / MINUTE_SECONDS);
    if(minutes < HOUR_MINUTES) return `${minutes}m`;

    return `${Math.floor(minutes / HOUR_MINUTES)}h ${String(minutes % HOUR_MINUTES).padStart(2, '0')}m`;
};

export const endLineOf = ({ exitCode, end }: Ending, elapsedMs: number): TerminalLine => {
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
