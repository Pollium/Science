import { Agent, AgentMessage } from '@science/contracts/agents/domain';
import { LANE_WIDTH } from '@/mock/agents';
import { Edge, MarkerType, Node } from '@xyflow/react';

export type AgentNodeData = {
    agent: Agent;
    isLatest: boolean;
};

export type AgentFlowNode = Node<AgentNodeData, 'agent'>;

export type LaneNodeData = {
    label: string;
};

export type LaneFlowNode = Node<LaneNodeData, 'lane'>;

const LANE_LABEL_OFFSET = 44;

const FLOWING_COUNT = 4;

export const laneNodesOf = (lanes: string[]): LaneFlowNode[] => lanes.map((label, index) => ({
    id: `lane:${label}`,
    type: 'lane',
    position: { x: index * LANE_WIDTH, y: -LANE_LABEL_OFFSET },
    selectable: false,
    draggable: false,
    data: { label }
}));

export const nodesOf = (agents: Agent[], latest: AgentMessage | undefined, selectedId: string | null): AgentFlowNode[] => agents.map((agent) => ({
    id: agent.id,
    type: 'agent',
    position: agent.position,
    selected: agent.id === selectedId,
    data: { agent, isLatest: latest !== undefined && (latest.fromId === agent.id || latest.toId === agent.id) }
}));

const plannedEdgesOf = (agents: Agent[]): Edge[] => {
    const lead = agents.find((agent) => agent.role === 'lead');
    if(lead === undefined) return [];

    return agents.filter((agent) => agent.status === 'planned').map((agent) => ({
        id: `${lead.id}~${agent.id}`,
        source: lead.id,
        target: agent.id,
        className: 'is-planned'
    }));
};

const focusOf = (source: string, target: string, selectedId: string | null): string => {
    if(selectedId === null) return '';

    return source === selectedId || target === selectedId ? 'is-focus' : 'is-dim';
};

export const edgesOf = (agents: Agent[], messages: AgentMessage[], selectedId: string | null): Edge[] => {
    const recent = new Set(messages.slice(-FLOWING_COUNT).map((message) => `${message.fromId}>${message.toId}`));
    const pairs = new Map<string, number>();
    for(const message of messages){
        const key = `${message.fromId}>${message.toId}`;
        pairs.set(key, (pairs.get(key) ?? 0) + 1);
    }

    const spoken = [...pairs.entries()].map(([key, total]) => {
        const [source, target] = key.split('>');
        const isFlowing = recent.has(key);

        return {
            id: key,
            source,
            target,
            animated: isFlowing,
            className: `${isFlowing ? 'is-flowing' : ''} ${focusOf(source, target, selectedId)}`,
            label: total > 1 ? String(total) : undefined,
            labelStyle: { fontSize: 10, fill: 'var(--muted)' },
            labelBgStyle: { fill: 'var(--panel)' },
            markerEnd: { type: MarkerType.ArrowClosed, width: 14, height: 14, color: 'var(--faint)' }
        };
    });

    return [...spoken, ...plannedEdgesOf(agents)];
};
