import AgentModel from '@/modules/agents/models/Agent';
import AgentLoop from '@/modules/fleet/models/AgentLoop';
import FleetRun from '@/modules/fleet/models/FleetRun';
import { isFleetEnabled } from '@/modules/fleet/services/enabled';
import { deliver } from '@/modules/fleet/services/inbox';
import { resumeMoves } from '@/modules/fleet/services/moves';
import { continueLoops } from '@/modules/fleet/services/runs';
import { PROCESS, startSoon } from '@/modules/fleet/services/schedule';
import PipelineModel from '@/modules/pipelines/models/Pipeline';
import ReviewItemModel from '@/modules/reviews/models/ReviewItem';
import { closeLostTerminals } from '@/modules/terminals/services/endings';
import { In, Not } from 'typeorm';

const STALL_NUDGE = 'Every agent in the fleet is idle and nothing waits for the researcher. Decide what happens next: hand out the next tasks, create the agents the next stage needs, or advance the stage.';

const isStalled = async (pipeline: PipelineModel): Promise<boolean> => {
    if(pipeline.stage === 'complete') return false;
    const busy = await AgentLoop.existsBy({ pipelineId: pipeline.id, state: In(['ready', 'thinking', 'waiting']) });

    return !busy && !(await ReviewItemModel.existsBy({ pipelineId: pipeline.id, state: 'waiting' }));
};

const nudge = async (run: FleetRun) => {
    const pipeline = await PipelineModel.findOneByOrFail({ id: run.pipelineId });
    if(!(await isStalled(pipeline))) return;
    const orchestrator = await AgentModel.findOneByOrFail({ pipelineId: run.pipelineId, role: 'orchestrator' });
    await FleetRun.update({ id: run.id }, { isNudged: true });
    await deliver(orchestrator.id, STALL_NUDGE);
};

export const sweep = async () => {
    if(!isFleetEnabled()) return;
    await FleetRun.update({ state: 'provisioning', claimedBy: Not(PROCESS) }, { state: 'starting', claimedBy: null });
    await AgentLoop.update({ state: 'thinking', claimedBy: Not(PROCESS) }, { state: 'ready', claimedBy: null });
    for(const run of await FleetRun.findBy({ state: 'starting' })) await startSoon(run.pipelineId);
    await resumeMoves();
    const running = await FleetRun.findBy({ state: 'running' });
    await closeLostTerminals(running.map((run) => run.pipelineId));
    const paused = new Set((await PipelineModel.find({ select: { id: true }, where: { id: In(running.map((run) => run.pipelineId)), status: 'paused' } })).map((pipeline) => pipeline.id));
    for(const run of running.filter((entry) => !paused.has(entry.pipelineId))){
        await continueLoops(run.pipelineId);
        if(!run.isNudged) await nudge(run);
    }
};
