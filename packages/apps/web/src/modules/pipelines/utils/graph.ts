import { LANE_WIDTH, Link, Point, Slot, route, slotPosition } from '@/modules/pipelines/utils/routing';
import { Agent, AgentMessage } from '@science/contracts/agents/domain';
import { Edge, Node } from '@xyflow/react';

export type AgentNodeData = {
    agent: Agent;
    isLatest: boolean;
};

export type AgentFlowNode = Node<AgentNodeData, 'agent'>;

export type LaneNodeData = {
    label: string;
};

export type LaneFlowNode = Node<LaneNodeData, 'lane'>;

export type Flow = 'forward' | 'backward' | 'none';

export type RoutedEdgeData = {
    points: Point[];
    isToTarget: boolean;
    isToSource: boolean;
    flow: Flow;
    count: number;
};

export type RoutedFlowEdge = Edge<RoutedEdgeData, 'routed'>;

interface Pair{
    id: string;
    source: string;
    target: string;
    isToTarget: boolean;
    isToSource: boolean;
    count: number;
    isPlanned: boolean;
    last: AgentMessage | null;
}

const LANE_LABEL_OFFSET = 44;
const FLOWING_COUNT = 4;

export const laneNodesOf = (lanes: string[]): LaneFlowNode[] => lanes.flatMap((label, index) => label === '' ? [] : [{
    id: `lane:${label}`,
    type: 'lane',
    position: { x: index * LANE_WIDTH, y: -LANE_LABEL_OFFSET },
    selectable: false,
    draggable: false,
    data: { label }
}]);

export const nodesOf = (agents: Agent[], latest: AgentMessage | undefined, selectedId: string | null): AgentFlowNode[] => agents.map((agent) => ({
    id: agent.id,
    type: 'agent',
    position: slotPosition(agent),
    selected: agent.id === selectedId,
    data: { agent, isLatest: latest !== undefined && (latest.fromId === agent.id || latest.toId === agent.id) }
}));

const keyOf = (first: string, second: string): string => [first, second].sort().join('~');

const pairsOf = (agents: Agent[], messages: AgentMessage[]): Pair[] => {
    const pairs = new Map<string, Pair>();
    for(const message of messages){
        const key = keyOf(message.fromId, message.toId);
        const pair = pairs.get(key) ?? { id: key, source: message.fromId, target: message.toId, isToTarget: false, isToSource: false, count: 0, isPlanned: false, last: null };
        const isForward = message.fromId === pair.source;
        pairs.set(key, { ...pair, isToTarget: pair.isToTarget || isForward, isToSource: pair.isToSource || !isForward, count: pair.count + 1, last: message });
    }
    const maker = agents.find((agent) => agent.role === 'orchestrator') ?? agents.find((agent) => agent.role === 'lead');
    for(const agent of agents.filter((entry) => entry.status === 'planned')){
        if(maker === undefined || maker.id === agent.id) continue;
        const key = keyOf(maker.id, agent.id);
        if(!pairs.has(key)) pairs.set(key, { id: key, source: maker.id, target: agent.id, isToTarget: true, isToSource: false, count: 0, isPlanned: true, last: null });
    }

    return [...pairs.values()];
};

const flowOf = (pair: Pair, flowing: Set<string>): Flow => {
    if(pair.last === null || !flowing.has(pair.last.id)) return 'none';

    return pair.last.fromId === pair.source ? 'forward' : 'backward';
};

const focusOf = (pair: Pair, selectedId: string | null): string => {
    if(selectedId === null) return '';

    return pair.source === selectedId || pair.target === selectedId ? 'is-focus' : 'is-dim';
};

export const edgesOf = (agents: Agent[], messages: AgentMessage[], selectedId: string | null): RoutedFlowEdge[] => {
    const pairs = pairsOf(agents, messages);
    const slots = new Map<string, Slot>(agents.map((agent) => [agent.id, agent]));
    const links: Link[] = pairs.map((pair) => ({ id: pair.id, from: pair.source, to: pair.target }));
    const paths = route(links, slots);
    const flowing = new Set(messages.slice(-FLOWING_COUNT).map((message) => message.id));

    return pairs.flatMap((pair) => {
        const points = paths.get(pair.id);
        if(points === undefined) return [];
        const flow = flowOf(pair, flowing);

        return [{
            id: pair.id,
            type: 'routed',
            source: pair.source,
            target: pair.target,
            className: [pair.isPlanned ? 'is-planned' : '', flow === 'none' ? '' : 'is-flowing', focusOf(pair, selectedId)].join(' '),
            data: { points, isToTarget: pair.isToTarget, isToSource: pair.isToSource, flow, count: pair.count }
        }];
    });
};
