import { StatusTone } from '@/shared/components/StatusText';
import { LineTone, Terminal, TerminalState } from '@science/contracts/terminals/domain';

export const STATE_TONE: Record<TerminalState, StatusTone> = {
    running: 'live',
    idle: 'idle',
    finished: 'done',
    failed: 'stop'
};

export const LINE_TONE: Record<LineTone, string> = {
    plain: 'text-foreground/85',
    muted: 'text-muted',
    warn: 'text-wait',
    error: 'text-stop',
    ok: 'text-live'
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
