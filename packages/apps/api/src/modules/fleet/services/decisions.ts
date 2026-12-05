import AgentModel from '@/modules/agents/models/Agent';
import AgentService from '@/modules/agents/services/agents';
import FleetRun from '@/modules/fleet/models/FleetRun';
import { deliver } from '@/modules/fleet/services/inbox';
import { describeLimits, raised } from '@/modules/fleet/services/limits';
import { pipelineModel } from '@/modules/pipelines/services/owned';
import PipelineService from '@/modules/pipelines/services/pipelines';
import ReviewItemModel from '@/modules/reviews/models/ReviewItem';
import { ReviewDecided } from '@/modules/reviews/services/reviews';
import { RESEARCHER } from '@science/contracts/agents/domain';
import { ReviewOutcome } from '@science/contracts/reviews/domain';

const agents = new AgentService();
const pipelines = new PipelineService();

const toAsker = (title: string, state: ReviewOutcome, note: string): string => {
    if(state === 'approved') return `The researcher approved "${title}".${note === '' ? '' : ` They added: ${note}`} Carry on.`;
    if(state === 'changes') return `The researcher sent "${title}" back with this note: ${note} Do what it asks, then ask them again.`;
    if(state === 'rejected') return `The researcher rejected "${title}".${note === '' ? '' : ` They added: ${note}`} Stop that line of work and tell the orchestrator what you will do instead.`;

    return `The researcher left "${title}" to you. Decide, carry on, and tell the researcher with message_agent what you chose and why.`;
};

const OUTCOME_WORDS: Record<ReviewOutcome, string> = {
    approved: 'approved it',
    changes: 'sent it back',
    rejected: 'rejected it',
    delegated: 'left the decision to them'
};

const toOrchestrator = (asker: AgentModel, title: string, state: ReviewOutcome, note: string): string => `${asker.name} asked the researcher "${title}", and they ${OUTCOME_WORDS[state]}.${note === '' ? '' : ` Their note: ${note}`}`;

const goPastLimit = async (run: FleetRun, { labId, pipelineId, agentId, state, note }: ReviewDecided) => {
    if(state === 'rejected'){
        await agents.post(pipelineId, { fromId: agentId, toId: RESEARCHER, kind: 'note', body: 'The fleet stays paused at its limit, and everything it made so far is in the workspace. If you resume the pipeline, it stops again at the same limit and asks you once more.' });
        return;
    }
    const pipeline = await pipelineModel(pipelineId);
    const limits = raised(pipeline, run.firstLimits);
    await pipelines.setLimits(pipelineId, limits);
    await FleetRun.update({ id: run.id }, { state: 'running' });
    if(state === 'delegated') await agents.post(pipelineId, { fromId: agentId, toId: RESEARCHER, kind: 'note', body: `You left the limit to me. I gave the fleet as much again as you first allowed, so the limits are now ${describeLimits(limits)}, and it carries on from where it stopped.` });
    if(state === 'changes') await deliver(agentId, `The researcher raised the limits to ${describeLimits(limits)} and wrote: ${note} Turn this into tasks for the agents it concerns.`);
    await pipelines.resume(labId, pipelineId);
};

export const deliverDecision = async (run: FleetRun, event: ReviewDecided) => {
    if(event.kind === 'limit') return goPastLimit(run, event);
    const { title } = await ReviewItemModel.findOneByOrFail({ id: event.reviewId });
    const asker = await AgentModel.findOneByOrFail({ id: event.agentId });
    await deliver(asker.id, toAsker(title, event.state, event.note));
    if(asker.role === 'orchestrator') return;
    const orchestrator = await AgentModel.findOneByOrFail({ pipelineId: event.pipelineId, role: 'orchestrator' });
    await deliver(orchestrator.id, toOrchestrator(asker, title, event.state, event.note));
};
