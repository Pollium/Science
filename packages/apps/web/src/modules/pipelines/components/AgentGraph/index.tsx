import AgentNode from '@/modules/pipelines/components/AgentNode';
import LaneNode from '@/modules/pipelines/components/LaneNode';
import RoutedEdge from '@/modules/pipelines/components/RoutedEdge';
import { AgentFlowNode, LaneFlowNode, RoutedFlowEdge, edgesOf, laneNodesOf, nodesOf } from '@/modules/pipelines/utils/graph';
import { NODE_HEIGHT, slotPosition } from '@/modules/pipelines/utils/routing';
import { Agent, AgentMessage } from '@science/contracts/agents/domain';
import { Background, BackgroundVariant, Controls, ReactFlow, ReactFlowInstance } from '@xyflow/react';
import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';

export interface Dock{
    agentId: string;
    tone: 'wait' | 'line';
    isRoomy: boolean;
    content: ReactNode;
}

interface AgentGraphProps{
    agents: Agent[];
    lanes: string[];
    messages: AgentMessage[];
    selectedId: string | null;
    dock: Dock | null;
    rightRoom: number;
    onSelect: (agentId: string | null) => void;
}

interface Tie{
    d: string;
    x: number;
    y: number;
}

const NODE_TYPES = { agent: AgentNode, lane: LaneNode };
const EDGE_TYPES = { routed: RoutedEdge };
const PADDING = 28;
const DOCK_ROOM = 416;
const DOCK_ANCHOR = 44;
const NODE_GAP = 6;
const DOT_GAP = 20;
const STROKE = { wait: 'var(--wait)', line: 'var(--faint)' };

const fitOf = (left: number, right: number) => ({ padding: { top: PADDING, right: right + PADDING, bottom: PADDING, left: Math.max(left, PADDING) }, maxZoom: 1 });

const AgentGraph = ({ agents, lanes, messages, selectedId, dock, rightRoom, onSelect }: AgentGraphProps) => {
    const box = useRef<HTMLDivElement>(null);
    const holder = useRef<HTMLDivElement>(null);
    const [flow, setFlow] = useState<ReactFlowInstance<AgentFlowNode | LaneFlowNode, RoutedFlowEdge> | null>(null);
    const [tie, setTie] = useState<Tie | null>(null);
    const target = agents.find((agent) => agent.id === dock?.agentId);
    const leftRoom = dock?.isRoomy === true ? DOCK_ROOM : PADDING;

    const measure = useCallback(() => {
        const frame = box.current?.getBoundingClientRect();
        const card = holder.current?.getBoundingClientRect();
        if(flow === null || target === undefined || frame === undefined || card === undefined){
            setTie(null);
            return;
        }
        const slot = slotPosition(target);
        const node = flow.flowToScreenPosition({ x: slot.x, y: slot.y + NODE_HEIGHT / 2 });
        const startX = card.right - frame.left;
        const startY = Math.min(card.top + DOCK_ANCHOR, card.top + card.height / 2) - frame.top;
        const endX = node.x - frame.left - NODE_GAP;
        const endY = node.y - frame.top;
        const bend = Math.max(24, (endX - startX) / 2);
        setTie(endX - startX < 12 ? null : { d: `M ${startX} ${startY} C ${startX + bend} ${startY}, ${endX - bend} ${endY}, ${endX} ${endY}`, x: endX, y: endY });
    }, [flow, target]);

    useEffect(() => {
        const node = box.current;
        if(node === null || flow === null) return;
        const refit = () => {
            void flow.fitView(fitOf(leftRoom, rightRoom)).then(() => requestAnimationFrame(measure));
        };
        refit();
        const observer = new ResizeObserver(refit);
        observer.observe(node);
        if(holder.current !== null) observer.observe(holder.current);

        return () => observer.disconnect();
    }, [flow, leftRoom, rightRoom, measure, dock?.agentId]);

    return (
        <div ref={box} className='relative h-full w-full'>
            <ReactFlow
                nodes={[...laneNodesOf(lanes), ...nodesOf(agents, messages.at(-1), selectedId)]}
                edges={edgesOf(agents, messages, selectedId)}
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
                <Controls showInteractive={false} orientation='horizontal' position='bottom-left' />
            </ReactFlow>
            {dock === null || target === undefined ? null : (
                <>
                    {tie === null ? null : (
                        <svg aria-hidden='true' className='pointer-events-none absolute inset-0 size-full overflow-visible'>
                            <path d={tie.d} fill='none' stroke={STROKE[dock.tone]} strokeOpacity={0.6} strokeWidth={1.25} strokeLinecap='round' />
                            <circle cx={tie.x} cy={tie.y} r={3} fill={STROKE[dock.tone]} />
                        </svg>
                    )}
                    <div ref={holder} className='absolute left-4 top-4 flex max-h-[calc(100%-5rem)] max-w-[calc(100%-2rem)]'>
                        {dock.content}
                    </div>
                </>
            )}
        </div>
    );
};

export default AgentGraph;
