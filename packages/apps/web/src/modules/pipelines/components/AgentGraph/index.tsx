import AgentNode from '@/modules/pipelines/components/AgentNode';
import LaneNode from '@/modules/pipelines/components/LaneNode';
import RoutedEdge from '@/modules/pipelines/components/RoutedEdge';
import { AgentFlowNode, LaneFlowNode, RoutedFlowEdge, edgesOf, laneNodesOf, nodesOf } from '@/modules/pipelines/utils/graph';
import { Agent, AgentMessage } from '@science/contracts/agents/domain';
import { Background, BackgroundVariant, Controls, ReactFlow, ReactFlowInstance } from '@xyflow/react';
import { useEffect, useRef, useState } from 'react';

interface AgentGraphProps{
    agents: Agent[];
    lanes: string[];
    messages: AgentMessage[];
    selectedId: string | null;
    onSelect: (agentId: string | null) => void;
}

const NODE_TYPES = { agent: AgentNode, lane: LaneNode };
const EDGE_TYPES = { routed: RoutedEdge };
const FIT = { padding: 28, maxZoom: 1 };
const DOT_GAP = 20;

const AgentGraph = ({ agents, lanes, messages, selectedId, onSelect }: AgentGraphProps) => {
    const box = useRef<HTMLDivElement>(null);
    const [flow, setFlow] = useState<ReactFlowInstance<AgentFlowNode | LaneFlowNode, RoutedFlowEdge> | null>(null);

    useEffect(() => {
        const node = box.current;
        if(node === null || flow === null) return;
        const observer = new ResizeObserver(() => void flow.fitView(FIT));
        observer.observe(node);

        return () => observer.disconnect();
    }, [flow]);

    return (
        <div ref={box} className='h-full w-full'>
            <ReactFlow
                nodes={[...laneNodesOf(lanes), ...nodesOf(agents, messages.at(-1), selectedId)]}
                edges={edgesOf(agents, messages, selectedId)}
                nodeTypes={NODE_TYPES}
                edgeTypes={EDGE_TYPES}
                onInit={setFlow}
                onNodeClick={(_, node) => onSelect(node.type === 'agent' ? node.id : null)}
                onPaneClick={() => onSelect(null)}
                nodesDraggable={false}
                nodesConnectable={false}
                fitView
                fitViewOptions={FIT}
                minZoom={0.3}
                proOptions={{ hideAttribution: true }}
                aria-label='Agents of this pipeline and the messages between them'
            >
                <Background variant={BackgroundVariant.Dots} gap={DOT_GAP} size={1} color='var(--line)' />
                <Controls showInteractive={false} orientation='horizontal' position='top-right' />
            </ReactFlow>
        </div>
    );
};

export default AgentGraph;
