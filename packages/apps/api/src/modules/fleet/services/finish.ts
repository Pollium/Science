import AgentModel from '@/modules/agents/models/Agent';
import AgentService from '@/modules/agents/services/agents';
import AgentLoop from '@/modules/fleet/models/AgentLoop';
import FleetRun from '@/modules/fleet/models/FleetRun';
import { Not } from 'typeorm';

const agents = new AgentService();

export const finishRun = async (pipelineId: string) => {
    await FleetRun.update({ pipelineId }, { state: 'finished', claimedBy: null });
    await AgentLoop.update({ pipelineId }, { state: 'done' });
    const active = await AgentModel.findBy({ pipelineId, status: Not('planned') });
    for(const agent of active.filter((entry) => entry.status !== 'done')) await agents.setStatus(agent.id, { status: 'done', task: agent.task });
};
