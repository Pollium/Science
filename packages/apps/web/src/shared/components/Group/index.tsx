import { StatusTone } from '@/shared/components/StatusText';
import { ChevronDown } from 'lucide-react';
import { ReactNode } from 'react';

interface GroupProps{
    title: string;
    count: number;
    tone?: StatusTone;
    children: ReactNode;
}

const TONES: Record<StatusTone, string> = {
    live: 'text-live',
    wait: 'text-wait',
    stop: 'text-stop',
    idle: 'text-muted',
    done: 'text-muted'
};

const Group = ({ title, count, tone, children }: GroupProps) => (
    <details open className='group/section'>
        <summary className='flex h-9 cursor-pointer list-none items-center gap-2 border-b border-line bg-band px-4 text-[13px] font-medium transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground/30 [&::-webkit-details-marker]:hidden'>
            <span className={tone === undefined ? 'text-foreground' : TONES[tone]}>{title}</span>
            <span className='font-normal text-faint tabular-nums'>{count}</span>
            <ChevronDown className='ms-auto size-4 -rotate-90 text-muted transition-transform group-open/section:rotate-0' aria-hidden='true' />
        </summary>
        {children}
    </details>
);

export default Group;
