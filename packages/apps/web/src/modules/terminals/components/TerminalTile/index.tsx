import { useTerminalLines } from '@/modules/terminals/hooks/use-terminal-lines';
import { LINE_MARK, LINE_TONE, STATE_TEXT, stateLabel } from '@/modules/terminals/utils/labels';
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
const HOME = '/workspace';

const pathOf = (cwd: string): string => cwd.startsWith(HOME) ? `~${cwd.slice(HOME.length)}` : cwd;

const TerminalTile = ({ terminal, agentName, isWide, onToggle }: TerminalTileProps) => {
    const lines = useTerminalLines(terminal);
    const body = useRef<HTMLDivElement>(null);
    const isPinned = useRef(true);
    const isRunning = terminal.state === 'running';

    useLayoutEffect(() => {
        const node = body.current;
        if(node !== null && isPinned.current) node.scrollTop = node.scrollHeight;
    }, [lines, isWide]);

    return (
        <article aria-label={`${agentName}, ${terminal.title}`} className={`flex min-w-0 flex-col overflow-hidden rounded-xl border border-term-line bg-term text-term-text ${isWide ? 'md:col-span-2 2xl:col-span-3' : ''}`}>
            <header className='flex h-10 shrink-0 items-center gap-2 border-b border-term-line ps-4 pe-1.5 text-[12.5px]'>
                <span className='shrink-0 font-medium'>{agentName}</span>
                <span className='min-w-0 truncate text-term-quiet'>{terminal.title}</span>
                <span className={`ms-auto flex shrink-0 items-center gap-1.5 ${STATE_TEXT[terminal.state]}`}>
                    {isRunning ? <span className='size-1.5 rounded-full bg-current animate-pulse-dot' aria-hidden='true' /> : null}
                    {stateLabel(terminal)}
                </span>
                {isRunning ? <span className='shrink-0 text-term-quiet tabular-nums'>{elapsed(terminal.startedAt)}</span> : null}
                <button type='button' onClick={onToggle} aria-label={isWide ? 'Shrink' : 'Widen'} title={isWide ? 'Shrink' : 'Widen'} className='grid size-7 shrink-0 place-items-center rounded-md text-term-quiet transition-colors hover:bg-term-text/[0.06] hover:text-term-text'>
                    {isWide ? <Minimize2 className='size-[14px]' aria-hidden='true' /> : <Maximize2 className='size-[14px]' aria-hidden='true' />}
                </button>
            </header>
            <div
                ref={body}
                onScroll={(event) => {
                    const node = event.currentTarget;
                    isPinned.current = node.scrollHeight - node.scrollTop - node.clientHeight < PINNED_SLACK;
                }}
                className={`overflow-auto p-4 font-terminal text-[12.5px] leading-[1.6] ${isWide ? 'h-[32rem]' : 'h-64'}`}
            >
                <p className='whitespace-pre text-term-info'>{pathOf(terminal.cwd)}</p>
                <p className='mb-1 whitespace-pre'><span className={terminal.state === 'failed' ? 'text-term-error' : 'text-term-text'}>▲ </span>{terminal.command}</p>
                {lines.map((line, index) => <p key={index} className={`whitespace-pre ${LINE_TONE[line.tone]}`}>{LINE_MARK[line.tone]}{line.text}</p>)}
            </div>
        </article>
    );
};

export default TerminalTile;
