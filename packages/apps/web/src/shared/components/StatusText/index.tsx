import { ReactNode } from 'react';

export type StatusTone = 'live' | 'wait' | 'stop' | 'idle' | 'done';

interface StatusTextProps{
    tone: StatusTone;
    children: ReactNode;
}

const TONES: Record<StatusTone, string> = {
    live: 'text-live',
    wait: 'text-wait',
    stop: 'text-stop',
    idle: 'text-muted',
    done: 'text-faint'
};

const StatusText = ({ tone, children }: StatusTextProps) => <span className={`shrink-0 ${TONES[tone]}`}>{children}</span>;

export default StatusText;
