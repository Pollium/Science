import Agent from '@/modules/agents/models/Agent';
import Pipeline from '@/modules/pipelines/models/Pipeline';
import { Activity } from '@science/contracts/analytics/domain';
import { In } from 'typeorm';

export const activityOf = async (labId: string): Promise<Activity> => {
    const pipelines = await Pipeline.find({ select: { id: true }, where: { labId } });
    if(pipelines.length === 0) return { working: 0, pipelines: [] };
    const working = await Agent.find({ select: { pipelineId: true }, where: { pipelineId: In(pipelines.map((pipeline) => pipeline.id)), status: 'working' } });
    const counts = new Map<string, number>();
    for(const agent of working) counts.set(agent.pipelineId, (counts.get(agent.pipelineId) ?? 0) + 1);

    return { working: working.length, pipelines: [...counts].map(([pipelineId, count]) => ({ pipelineId, working: count })) };
};
