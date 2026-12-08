import { Placement, placementKey, placementOf } from '@/modules/pipelines/utils/graph';
import { Agent, AgentMessage } from '@science/contracts/agents/domain';
import { useState } from 'react';

export const usePlacement = (agents: Agent[], messages: AgentMessage[], lanes: string[]): Placement => {
    const key = placementKey(agents, messages, lanes);
    const [current, setCurrent] = useState(() => ({ key, placement: placementOf(agents, messages, lanes, null) }));
    if(current.key === key) return current.placement;
    const next = { key, placement: placementOf(agents, messages, lanes, current.placement.arrangement) };
    setCurrent(next);

    return next.placement;
};
