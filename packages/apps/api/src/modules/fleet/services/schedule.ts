import { LoopState } from '@/modules/fleet/contracts/states';
import AgentLoop from '@/modules/fleet/models/AgentLoop';
import AgentStepQueue from '@/modules/fleet/queues/AgentStep';
import FleetMoveQueue from '@/modules/fleet/queues/FleetMove';
import FleetStartQueue from '@/modules/fleet/queues/FleetStart';
import { randomUUID } from 'node:crypto';
import { In } from 'typeorm';

export const PROCESS = randomUUID();

const WAKEABLE: LoopState[] = ['idle', 'waiting', 'done'];

let steps: AgentStepQueue | undefined;
let starts: FleetStartQueue | undefined;
let moves: FleetMoveQueue | undefined;

export const stepSoon = (agentId: string): Promise<void> => {
    steps ??= new AgentStepQueue();

    return steps.add({ agentId });
};

export const startSoon = (pipelineId: string): Promise<void> => {
    starts ??= new FleetStartQueue();

    return starts.add({ pipelineId });
};

export const moveSoon = (pipelineId: string): Promise<void> => {
    moves ??= new FleetMoveQueue();

    return moves.add({ pipelineId });
};

export const wake = async (agentId: string) => {
    await AgentLoop.update({ agentId, state: In(WAKEABLE) }, { state: 'ready' });
    await stepSoon(agentId);
};

export const claim = async (agentId: string): Promise<AgentLoop | null> => {
    const { affected } = await AgentLoop.update({ agentId, state: 'ready' }, { state: 'thinking', claimedBy: PROCESS });

    return affected === 1 ? AgentLoop.findOneBy({ agentId }) : null;
};
