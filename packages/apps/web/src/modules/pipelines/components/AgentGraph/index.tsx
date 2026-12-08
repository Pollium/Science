import AgentNode from '@/modules/pipelines/components/AgentNode';
import LaneNode from '@/modules/pipelines/components/LaneNode';
import RoutedEdge from '@/modules/pipelines/components/RoutedEdge';
import { usePlacement } from '@/modules/pipelines/hooks/use-placement';
import { AgentFlowNode, LaneFlowNode, RoutedFlowEdge, edgesOf, laneNodesOf, nodesOf } from '@/modules/pipelines/utils/graph';
import { NODE_HEIGHT, slotPosition } from '@/modules/pipelines/utils/routing';
import { Agent, AgentMessage } from '@science/contracts/agents/domain';
import { Background, BackgroundVariant, Controls, ReactFlow, ReactFlowInstance } from '@xyflow/react';
import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';

export type DockTone = 'wait' | 'line';

export interface Dock{
    key: string;
    agentId: string;
    tone: DockTone;
    isRoomy: boolean;
    content: ReactNode;
}

interface AgentGraphProps{
    agents: Agent[];
    lanes: string[];
    messages: AgentMessage[];
    selectedId: string | null;
    aside: ReactNode;
    isAsideRoomy: boolean;
    docks: Dock[];
    rightRoom: number;
    onSelect: (agentId: string | null) => void;
}

interface Tie{
    key: string;
    tone: DockTone;
    d: string;
    x: number;
    y: number;
}

const NODE_TYPES = { agent: AgentNode, lane: LaneNode };
const EDGE_TYPES = { routed: RoutedEdge };
const PADDING = 28;
const DOCK_ROOM = 416;
const DOCK_ANCHOR = 22;
const NODE_GAP = 6;
const DOT_GAP = 20;
const FIELD = '|';
const ENTRY = '\n';
const STROKE: Record<DockTone, string> = { wait: 'var(--wait)', line: 'var(--faint)' };

const fitOf = (left: number, right: number) => ({ padding: { top: PADDING + 24, right: right + PADDING, bottom: PADDING + 24, left: Math.max(left, PADDING) }, maxZoom: 1 });

const AgentGraph = ({ agents, lanes, messages, selectedId, aside, isAsideRoomy, docks, rightRoom, onSelect }: AgentGraphProps) => {
    const box = useRef<HTMLDivElement>(null);
    const column = useRef<HTMLDivElement>(null);
    const holders = useRef(new Map<string, HTMLElement>());
    const [flow, setFlow] = useState<ReactFlowInstance<AgentFlowNode | LaneFlowNode, RoutedFlowEdge> | null>(null);
    const [ties, setTies] = useState<Tie[]>([]);
    const placement = usePlacement(agents, messages, lanes);
    const leftRoom = isAsideRoomy || docks.some((dock) => dock.isRoomy) ? DOCK_ROOM : PADDING;
    const anchorKey = docks.map((dock) => [dock.key, dock.agentId, dock.tone].join(FIELD)).join(ENTRY);

    const measure = useCallback(() => {
        const frame = box.current?.getBoundingClientRect();
        if(flow === null || frame === undefined || anchorKey === ''){
            setTies([]);
            return;
        }
        setTies(anchorKey.split(ENTRY).flatMap((entry): Tie[] => {
            const [key = '', agentId = '', tone = ''] = entry.split(FIELD);
            const target = agents.find((agent) => agent.id === agentId);
            const card = holders.current.get(key)?.firstElementChild?.getBoundingClientRect();
            if(target === undefined || card === undefined) return [];
            const slot = slotPosition(placement.slots.get(target.id) ?? target);
            const node = flow.flowToScreenPosition({ x: slot.x, y: slot.y + NODE_HEIGHT / 2 });
            const startX = card.right - frame.left;
            const startY = Math.min(card.top + DOCK_ANCHOR, card.top + card.height / 2) - frame.top;
            const endX = node.x - frame.left - NODE_GAP;
            const endY = node.y - frame.top;
            if(endX - startX < 12) return [];
            const bend = Math.max(24, (endX - startX) / 2);

            return [{ key, tone: tone === 'wait' ? 'wait' : 'line', d: `M ${startX} ${startY} C ${startX + bend} ${startY}, ${endX - bend} ${endY}, ${endX} ${endY}`, x: endX, y: endY }];
        }));
    }, [flow, agents, placement, anchorKey]);

    useEffect(() => {
        const node = box.current;
        if(node === null || flow === null) return;
        const refit = () => {
            void flow.fitView(fitOf(leftRoom, rightRoom)).then(() => requestAnimationFrame(measure));
        };
        refit();
        const observer = new ResizeObserver(refit);
        observer.observe(node);
        if(column.current !== null) observer.observe(column.current);
        for(const holder of holders.current.values()) observer.observe(holder);

        return () => observer.disconnect();
    }, [flow, leftRoom, rightRoom, measure, anchorKey]);

    const holderRef = (key: string) => (node: HTMLDivElement | null) => {
        if(node === null) holders.current.delete(key);
        else holders.current.set(key, node);
    };

    return (
        <div ref={box} className='relative h-full w-full'>
            <ReactFlow
                nodes={[...laneNodesOf(placement.lanes, placement.top), ...nodesOf(agents, placement.slots, messages.at(-1), selectedId)]}
                edges={edgesOf(agents, messages, placement.slots, selectedId)}
                nodeTypes={NODE_TYPES}
                edgeTypes={EDGE_TYPES}
                onInit={setFlow}
                onMove={measure}
                onNodeClick={(_, node) => onSelect(node.type === 'agent' ? node.id : null)}
                onPaneClick={() => onSelect(null)}
                nodesDraggable={false}
                nodesConnectable={false}
                fitView
                fitViewOptions={fitOf(leftRoom, rightRoom)}
                minZoom={0.3}
                proOptions={{ hideAttribution: true }}
                aria-label='Agents of this pipeline and the messages between them'
            >
                <Background variant={BackgroundVariant.Dots} gap={DOT_GAP} size={1} color='var(--line)' />
                {ties.length === 0 ? null : (
                    <svg aria-hidden='true' className='pointer-events-none absolute inset-0 z-[3] size-full overflow-visible'>
                        {ties.map((tie) => (
                            <g key={tie.key}>
                                <path d={tie.d} fill='none' stroke={STROKE[tie.tone]} strokeOpacity={0.6} strokeWidth={1.25} strokeLinecap='round' />
                                <circle cx={tie.x} cy={tie.y} r={3} fill={STROKE[tie.tone]} />
                            </g>
                        ))}
                    </svg>
                )}
                <Controls showInteractive={false} orientation='horizontal' position='bottom-center' />
            </ReactFlow>
            {aside === null || !isAsideRoomy ? null : <div aria-hidden='true' className='veil pointer-events-none absolute inset-y-0 left-0 w-[25rem] max-w-full' />}
            {aside === null ? null : (
                <div className={`pointer-events-none absolute bottom-4 left-5 flex w-[21rem] max-w-[calc(100%-2.5rem)] flex-col ${docks.length > 0 && !docks.some((dock) => dock.isRoomy) ? 'top-16' : 'top-4'}`}>
                    <div className='pointer-events-auto flex min-h-0 flex-col'>{aside}</div>
                </div>
            )}
            {docks.length === 0 ? null : (
                <div ref={column} className='pointer-events-none absolute bottom-4 left-4 top-4 flex w-[22rem] max-w-[calc(100%-2rem)] flex-col gap-3'>
                    {docks.map((dock) => (
                        <div key={dock.key} ref={holderRef(dock.key)} className='pointer-events-auto flex min-h-0 shrink-0'>
                            {dock.content}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default AgentGraph;
