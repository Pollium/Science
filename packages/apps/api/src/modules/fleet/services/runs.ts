import AgentLoop from '@/modules/fleet/models/AgentLoop';
import FleetRun from '@/modules/fleet/models/FleetRun';
import { isFleetEnabled } from '@/modules/fleet/services/enabled';
import { hasUnread } from '@/modules/fleet/services/inbox';
import { startSoon, stepSoon, wake } from '@/modules/fleet/services/schedule';
import { FleetWorkspace } from '@/modules/fleet/services/workspace';
import PipelineModel from '@/modules/pipelines/models/Pipeline';
import Workspace from '@/modules/workspaces/models/Workspace';
import { Like } from 'typeorm';

const FLEET_WORKSPACES = 'pipelines/%';

export const runOf = async (pipelineId: string): Promise<FleetRun | null> => isFleetEnabled() ? FleetRun.findOneBy({ pipelineId }) : null;

export const startRun = async (labId: string, pipelineId: string) => {
    if(!isFleetEnabled()) return;
    const pipeline = await PipelineModel.findOneBy({ id: pipelineId, labId });
    if(pipeline === null) return;
    await FleetRun.create({ pipelineId, labId, state: 'starting', claimedBy: null, firstLimits: pipeline.limits, isNudged: false }).save();
    await startSoon(pipelineId);
};

export const continueLoops = async (pipelineId: string) => {
    const loops = await AgentLoop.findBy({ pipelineId });
    for(const loop of loops){
        if(loop.state === 'ready') await stepSoon(loop.agentId);
        else if(loop.state !== 'thinking' && await hasUnread(loop.agentId)) await wake(loop.agentId);
    }
};

export const resumeRun = async (pipelineId: string) => {
    const run = await runOf(pipelineId);
    if(run === null) return;
    if(run.state === 'starting') return startSoon(pipelineId);
    if(run.state === 'halted') await FleetRun.update({ id: run.id }, { state: 'running' });
    if(run.state === 'running' || run.state === 'halted') await continueLoops(pipelineId);
};

export const removeWorkspace = async (pipelineId: string) => {
    const workspace = await Workspace.findOneBy({ pipelineId, path: Like(FLEET_WORKSPACES) });
    if(workspace === null) return;
    try{
        await new FleetWorkspace(workspace).stop();
    }finally{
        await workspace.remove();
    }
};
