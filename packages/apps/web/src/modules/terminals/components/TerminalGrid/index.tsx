import TerminalTile from '@/modules/terminals/components/TerminalTile';
import { byActivity, byStart } from '@/modules/terminals/utils/labels';
import Empty from '@/shared/components/Empty';
import ViewTabs from '@/shared/components/ViewTabs';
import { parsed } from '@/shared/utils/json';
import { Agent } from '@science/contracts/agents/domain';
import { Terminal } from '@science/contracts/terminals/domain';
import { LayoutGrid } from 'lucide-react';
import { PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import typia from 'typia';

interface TerminalGridProps{
    terminals: Terminal[];
    agents: Agent[];
    agentId: string | null;
}

interface Frame{
    x: number;
    y: number;
    w: number;
    h: number;
    z: number;
}

type Frames = Record<string, Frame>;

const ALL = 'all';
const GAP = 16;
const TILE_WIDTH = 520;
const TILE_HEIGHT = 300;
const MIN_WIDTH = 340;
const MIN_HEIGHT = 180;
const KEEP_VISIBLE = 96;
const SAVE_MS = 250;
const BOARD = '(min-width: 48rem)';

const parseFrames = typia.json.createIsParse<Frames>();

const storageKey = (pipelineId: string): string => `science.terminals.${pipelineId}`;

const loadFrames = (pipelineId: string): Frames => {
    try{
        return parsed(parseFrames, localStorage.getItem(storageKey(pipelineId)) ?? '') ?? {};
    }catch{
        return {};
    }
};

const saveFrames = (pipelineId: string, frames: Frames): void => {
    try{
        localStorage.setItem(storageKey(pipelineId), JSON.stringify(frames));
    }catch{
        return;
    }
};

const tile = (ids: string[], width: number): Frames => {
    const columns = Math.max(1, Math.floor((width - GAP) / (TILE_WIDTH + GAP)));
    const w = (width - GAP * (columns + 1)) / columns;

    return Object.fromEntries(ids.map((id, index) => [id, {
        x: GAP + (index % columns) * (w + GAP),
        y: GAP + Math.floor(index / columns) * (TILE_HEIGHT + GAP),
        w,
        h: TILE_HEIGHT,
        z: index + 1
    }]));
};

const isOnButton = (event: PointerEvent<HTMLElement>): boolean => event.target instanceof Element && event.target.closest('button') !== null;

const TerminalGrid = ({ terminals, agents, agentId: chosenId }: TerminalGridProps) => {
    const pipelineId = terminals[0]?.pipelineId ?? '';
    const [agentId, setAgentId] = useState(chosenId !== null && terminals.some((terminal) => terminal.agentId === chosenId) ? chosenId : ALL);
    const [frames, setFrames] = useState<Frames>(() => loadFrames(pipelineId));
    const [fullId, setFullId] = useState<string | null>(null);
    const [size, setSize] = useState({ width: 0, height: 0 });
    const [isBoard, setBoard] = useState(() => window.matchMedia(BOARD).matches);
    const board = useRef<HTMLDivElement>(null);
    const ordered = [...terminals].sort(byActivity);
    const [firstSeen] = useState(() => ordered.map((terminal) => terminal.id));

    useLayoutEffect(() => {
        const node = board.current;
        if(node === null) return;
        const measure = () => {
            setSize({ width: node.clientWidth, height: node.clientHeight });
            setBoard(window.matchMedia(BOARD).matches);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(node);

        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        const id = window.setTimeout(() => saveFrames(pipelineId, frames), SAVE_MS);

        return () => window.clearTimeout(id);
    }, [pipelineId, frames]);

    if(terminals.length === 0) return <Empty>No terminals yet. An agent opens one when it runs something in the workspace.</Empty>;

    const owners = agents.filter((agent) => terminals.some((terminal) => terminal.agentId === agent.id));
    const nameOf = (id: string): string => agents.find((agent) => agent.id === id)?.name ?? 'Agent';
    const shown = ordered.filter((terminal) => agentId === ALL || terminal.agentId === agentId);
    const options = [
        { id: ALL, label: 'All', count: String(terminals.length) },
        ...owners.map((agent) => ({ id: agent.id, label: agent.name, count: String(terminals.filter((terminal) => terminal.agentId === agent.id).length) }))
    ];
    const arrived = terminals.filter((terminal) => !firstSeen.includes(terminal.id)).sort(byStart).map((terminal) => terminal.id);
    const layout: Frames = size.width === 0 ? frames : { ...tile([...firstSeen, ...arrived], size.width), ...frames };
    const top = Math.max(0, ...Object.values(layout).map((frame) => frame.z));
    const depth = Math.max(size.height, ...shown.map((terminal) => {
        const frame = layout[terminal.id];

        return frame === undefined ? 0 : frame.y + frame.h + GAP;
    }));

    const follow = (id: string, event: PointerEvent<HTMLElement>, isResize: boolean) => {
        const origin = layout[id];
        if(event.button !== 0 || origin === undefined || isOnButton(event) || fullId === id) return;
        event.preventDefault();
        setFrames((current) => ({ ...current, [id]: { ...origin, z: top + 1 } }));
        const startX = event.clientX;
        const startY = event.clientY;
        const move = (next: globalThis.PointerEvent) => {
            const dx = next.clientX - startX;
            const dy = next.clientY - startY;
            setFrames((current) => ({
                ...current,
                [id]: isResize
                    ? { ...origin, z: top + 1, w: Math.max(MIN_WIDTH, origin.w + dx), h: Math.max(MIN_HEIGHT, origin.h + dy) }
                    : { ...origin, z: top + 1, x: Math.min(Math.max(origin.x + dx, KEEP_VISIBLE - origin.w), size.width - KEEP_VISIBLE), y: Math.max(0, origin.y + dy) }
            }));
        };
        const stop = () => {
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', stop);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', stop);
    };

    const tidy = () => {
        setFullId(null);
        setFrames((current) => ({ ...current, ...tile(shown.map((terminal) => terminal.id), size.width) }));
    };

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <div className='flex h-11 shrink-0 items-center gap-2 border-b border-line px-3 sm:px-4'>
                <ViewTabs value={agentId} options={options} onChange={setAgentId} />
                {isBoard ? (
                    <button type='button' onClick={tidy} className='ms-auto flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-[12.5px] text-muted transition-colors hover:bg-hover hover:text-foreground'>
                        <LayoutGrid className='size-[15px]' aria-hidden='true' />
                        Tidy up
                    </button>
                ) : null}
            </div>
            <div ref={board} className='relative min-h-0 flex-1 overflow-auto bg-band bg-[radial-gradient(var(--line)_1px,transparent_1px)] bg-[length:20px_20px]'>
                {isBoard ? (
                    <div className='relative' style={{ height: fullId === null ? depth : size.height }}>
                        {shown.filter((terminal) => fullId === null || terminal.id === fullId).map((terminal) => {
                            const frame = layout[terminal.id];
                            if(frame === undefined) return null;
                            const isFull = fullId === terminal.id;
                            const box = isFull ? { left: GAP, top: GAP, width: size.width - GAP * 2, height: size.height - GAP * 2, zIndex: top + 2 } : { left: frame.x, top: frame.y, width: frame.w, height: frame.h, zIndex: frame.z };

                            return (
                                <TerminalTile
                                    key={terminal.id}
                                    terminal={terminal}
                                    agentName={nameOf(terminal.agentId)}
                                    isWide={isFull}
                                    isWindow
                                    style={box}
                                    onToggle={() => setFullId(isFull ? null : terminal.id)}
                                    onGrab={(event) => follow(terminal.id, event, false)}
                                    onResize={(event) => follow(terminal.id, event, true)}
                                />
                            );
                        })}
                    </div>
                ) : (
                    <div className='grid grid-cols-1 gap-3 p-3'>
                        {shown.map((terminal) => (
                            <TerminalTile
                                key={terminal.id}
                                terminal={terminal}
                                agentName={nameOf(terminal.agentId)}
                                isWide={fullId === terminal.id}
                                onToggle={() => setFullId(fullId === terminal.id ? null : terminal.id)}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default TerminalGrid;
