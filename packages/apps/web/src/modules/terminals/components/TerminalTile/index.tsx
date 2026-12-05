import { useTerminalLines } from '@/modules/terminals/hooks/use-terminal-lines';
import { LINE_TONE, STATE_TONE, stateLabel } from '@/modules/terminals/utils/labels';
import StatusText from '@/shared/components/StatusText';
import Tool from '@/shared/components/Tool';
import { elapsed } from '@/shared/utils/format';
import { Terminal } from '@science/contracts/terminals/domain';
import { Maximize2, Minimize2 } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';

interface TerminalTileProps{
    terminal: Terminal;
    agentName: string;
    isWide: boolean;
    onToggle: () => void;
}

const PINNED_SLACK = 24;

const TerminalTile = ({ terminal, agentName, isWide, onToggle }: TerminalTileProps) => {
    const lines = useTerminalLines(terminal);
    const body = useRef<HTMLDivElement>(null);
    const isPinned = useRef(true);

    useLayoutEffect(() => {
        const node = body.current;
        if(node !== null && isPinned.current) node.scrollTop = node.scrollHeight;
    }, [lines, isWide]);

    return (
        <article aria-label={`${agentName}, ${terminal.title}`} className={`dark flex min-w-0 flex-col overflow-hidden rounded-2xl bg-panel text-foreground shadow-[0_0_0_1px_var(--line),0_1px_2px_rgba(0,0,0,0.12)] ${isWide ? 'md:col-span-2 2xl:col-span-3' : ''}`}>
            <header className='flex h-10 shrink-0 items-center gap-2 border-b border-line ps-4 pe-2'>
                <span className='shrink-0 text-[12.5px] font-medium'>{agentName}</span>
                <span className='min-w-0 truncate text-[12.5px] text-muted'>{terminal.title}</span>
                <span className='ms-auto shrink-0 text-[12px]'>
                    {terminal.state === 'running' ? <span className='me-1.5 inline-block size-1.5 rounded-full bg-live align-middle animate-pulse-dot' aria-hidden='true' /> : null}
                    <StatusText tone={STATE_TONE[terminal.state]}>{stateLabel(terminal)}</StatusText>
                </span>
                {terminal.state === 'running' ? <span className='shrink-0 text-[12px] text-faint tabular-nums'>{elapsed(terminal.startedAt)}</span> : null}
                <Tool icon={isWide ? Minimize2 : Maximize2} hint={isWide ? 'Shrink' : 'Widen'} onPress={onToggle} />
            </header>
            <div
                ref={body}
                onScroll={(event) => {
                    const node = event.currentTarget;
                    isPinned.current = node.scrollHeight - node.scrollTop - node.clientHeight < PINNED_SLACK;
                }}
                className={`overflow-auto px-4 py-3 text-[12px] leading-[1.65] tabular-nums ${isWide ? 'h-[32rem]' : 'h-64'}`}
            >
                <p className='whitespace-pre text-foreground'><span className='text-faint'>{terminal.cwd} $ </span>{terminal.command}</p>
                {lines.map((line, index) => <p key={index} className={`whitespace-pre ${LINE_TONE[line.tone]}`}>{line.text}</p>)}
            </div>
        </article>
    );
};

export default TerminalTile;
