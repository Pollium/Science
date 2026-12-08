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
import Terminal from '@/modules/terminals/models/Terminal';
import { closeLostTerminals } from '@/modules/terminals/services/endings';
import { In, Not } from 'typeorm';

const STALL_NUDGE = 'Every agent in the fleet is idle and nothing waits for the researcher. Decide what happens next: hand out the next tasks, create the agents the next stage needs, or advance the stage.';
const STILL_STALLED = 'The fleet is still idle and nothing waits for the researcher, and your last answer called no tool, so nothing moved. Act now with a tool: assign or add the tasks that remain, create the agents they need, or call advance_stage if this stage is done.';
const FIRST_WAIT_MS = 600_000;
const LONGEST_WAIT_MS = 7_200_000;

export const nudgeDue = (run: FleetRun, now: number): boolean => {
    if(run.nudgedAt === null) return true;
    const wait = Math.min(LONGEST_WAIT_MS, FIRST_WAIT_MS * 2 ** Math.max(0, run.nudges - 1));

    return now - run.nudgedAt.getTime() >= wait;
};

const isStalled = async (pipeline: PipelineModel): Promise<boolean> => {
    if(pipeline.stage === 'complete') return false;
    const busy = await AgentLoop.existsBy({ pipelineId: pipeline.id, state: In(['ready', 'thinking', 'waiting']) });
    if(busy || await Terminal.existsBy({ pipelineId: pipeline.id, state: 'running' })) return false;

    return !(await ReviewItemModel.existsBy({ pipelineId: pipeline.id, state: 'waiting' }));
};

const nudge = async (run: FleetRun) => {
    const pipeline = await PipelineModel.findOneByOrFail({ id: run.pipelineId });
    if(!(await isStalled(pipeline))) return;
    const orchestrator = await AgentModel.findOneByOrFail({ pipelineId: run.pipelineId, role: 'orchestrator' });
    await FleetRun.update({ id: run.id }, { nudges: run.nudges + 1, nudgedAt: new Date() });
    await deliver(orchestrator.id, run.nudges === 0 ? STALL_NUDGE : STILL_STALLED);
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
        if(nudgeDue(run, Date.now())) await nudge(run);
    }
};
