import { LineTone, Terminal, TerminalState } from '@science/contracts/terminals/domain';

export const LINE_TONE: Record<LineTone, string> = {
    plain: 'text-term-output',
    muted: 'text-term-quiet',
    warn: 'text-term-warn',
    error: 'text-term-error',
    ok: 'text-term-ok'
};

export const LINE_MARK: Record<LineTone, string> = {
    plain: '',
    muted: '',
    warn: '▲ ',
    error: '✖ ',
    ok: '✔ '
};

export const STATE_TEXT: Record<TerminalState, string> = {
    running: 'text-term-ok',
    idle: 'text-term-info',
    finished: 'text-term-quiet',
    failed: 'text-term-error'
};

const ORDER: Record<TerminalState, number> = { running: 0, idle: 1, failed: 2, finished: 3 };

export const stateLabel = (terminal: Terminal): string => {
    if(terminal.state === 'running') return 'Running';
    if(terminal.state === 'idle') return 'Watching';
    if(terminal.state === 'failed') return 'Failed';

    return 'Finished';
};

export const isOpen = (terminal: Terminal): boolean => terminal.state === 'running' || terminal.state === 'idle';

export const byActivity = (left: Terminal, right: Terminal): number => ORDER[left.state] - ORDER[right.state] || Date.parse(right.startedAt) - Date.parse(left.startedAt);

export const byStart = (left: Terminal, right: Terminal): number => Date.parse(left.startedAt) - Date.parse(right.startedAt);
