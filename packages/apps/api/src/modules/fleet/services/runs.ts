import AgentModel from '@/modules/agents/models/Agent';
import AgentLoop from '@/modules/fleet/models/AgentLoop';
import FleetRun from '@/modules/fleet/models/FleetRun';
import { isFleetEnabled } from '@/modules/fleet/services/enabled';
import { hasUnread } from '@/modules/fleet/services/inbox';
import { isHeldForPaper } from '@/modules/fleet/services/paper-hold';
import { startSoon, stepSoon, wake } from '@/modules/fleet/services/schedule';
import PipelineModel from '@/modules/pipelines/models/Pipeline';

export const FAILURES_BEFORE_BLOCKED = 3;
const RETRY_BLOCKED_MS = 900_000;

export const runOf = async (pipelineId: string): Promise<FleetRun | null> => isFleetEnabled() ? FleetRun.findOneBy({ pipelineId }) : null;

export const startRun = async (labId: string, pipelineId: string) => {
    if(!isFleetEnabled()) return;
    const pipeline = await PipelineModel.findOneBy({ id: pipelineId, labId });
    if(pipeline === null) return;
    await FleetRun.create({ pipelineId, labId, state: 'starting', claimedBy: null, firstLimits: pipeline.limits, nudges: 0, nudgedAt: null }).save();
    await startSoon(pipelineId);
};

const isFailedLongAgo = (loop: AgentLoop, now: number): boolean => loop.state === 'idle' && loop.failures >= FAILURES_BEFORE_BLOCKED && now - loop.updatedAt.getTime() >= RETRY_BLOCKED_MS;

export const continueLoops = async (pipelineId: string) => {
    const pipeline = await PipelineModel.findOneByOrFail({ id: pipelineId });
    const roles = new Map((await AgentModel.findBy({ pipelineId })).map((agent) => [agent.id, agent.role]));
    const now = Date.now();
    for(const loop of await AgentLoop.findBy({ pipelineId })){
        const role = roles.get(loop.agentId);
        if(role !== undefined && isHeldForPaper(pipeline, role)) continue;
        if(loop.state === 'ready') await stepSoon(loop.agentId);
        else if(isFailedLongAgo(loop, now)) await wake(loop.agentId);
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
