export type DotTone = 'live' | 'wait' | 'stop' | 'idle' | 'done';

interface StatusDotProps{
    tone: DotTone;
    isPulsing?: boolean;
}

const TONES: Record<DotTone, string> = {
    live: 'bg-live',
    wait: 'bg-wait',
    stop: 'bg-stop',
    idle: 'border border-faint',
    done: 'bg-faint'
};

const StatusDot = ({ tone, isPulsing = false }: StatusDotProps) => (
    <span className={`inline-block size-2 shrink-0 rounded-full ${TONES[tone]} ${isPulsing ? 'animate-pulse-dot' : ''}`} aria-hidden='true' />
);

export default StatusDot;
