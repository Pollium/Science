import AgentService, { agentOf } from '@/modules/agents/services/agents';
import PipelineModel from '@/modules/pipelines/models/Pipeline';
import { toLab } from '@/modules/pipelines/services/live';
import { ownedPipeline, pipelineModel } from '@/modules/pipelines/services/owned';
import PipelineService from '@/modules/pipelines/services/pipelines';
import ReviewItemModel from '@/modules/reviews/models/ReviewItem';
import { handOffOf } from '@/modules/reviews/services/hand-off';
import { findOrThrow } from '@pollium/readable/database/queries';
import { eventBus } from '@pollium/readable/events/EventBus';
import { PipelineStatus } from '@science/contracts/pipelines/domain';
import { Claim, ReviewDecision, ReviewItem, ReviewKind, ReviewOutcome } from '@science/contracts/reviews/domain';
import { ReviewErrors } from '@science/contracts/reviews/errors';
import { In, Not } from 'typeorm';

export interface NewReview{
    agentId: string;
    kind: ReviewKind;
    title: string;
    summary: string;
    claims: Claim[];
    figure: string | null;
}

export interface ReviewDecided{
    labId: string;
    pipelineId: string;
    reviewId: string;
    agentId: string;
    kind: ReviewKind;
    state: ReviewOutcome;
    note: string;
}

declare global{
    interface EventMap{
        'review.decided': ReviewDecided;
    }
}

const AUTOPILOT_DECISION: ReviewDecision = { state: 'approved', note: 'Approved automatically, because this pipeline is on autopilot.' };

const toReview = (review: ReviewItemModel): ReviewItem => ({
    id: review.id,
    pipelineId: review.pipelineId,
    agentId: review.agentId,
    kind: review.kind,
    title: review.title,
    summary: review.summary,
    state: review.state,
    claims: review.claims,
    figure: review.figure,
    requestedAt: review.requestedAt.toISOString()
});

const heldBy = (kinds: ReviewKind[]): PipelineStatus | null => {
    if(kinds.includes('paper')) return 'review';

    return kinds.includes('question') ? 'waiting' : null;
};

const statusAfter = (held: PipelineStatus | null, current: PipelineStatus): PipelineStatus => {
    if(held !== null) return held;

    return current === 'waiting' || current === 'review' ? 'running' : current;
};

export default class ReviewService{
    #agents = new AgentService();
    #pipelines = new PipelineService();

    async list(labId: string): Promise<ReviewItem[]>{
        const pipelines = await PipelineModel.find({ select: { id: true }, where: { labId } });
        const reviews = await ReviewItemModel.find({ where: { pipelineId: In(pipelines.map((pipeline) => pipeline.id)) }, order: { requestedAt: 'DESC', id: 'DESC' } });

        return reviews.map(toReview);
    }

    async listOf(labId: string, pipelineId: string): Promise<ReviewItem[]>{
        await ownedPipeline(labId, pipelineId);
        const reviews = await ReviewItemModel.find({ where: { pipelineId }, order: { requestedAt: 'DESC', id: 'DESC' } });

        return reviews.map(toReview);
    }

    async decide(labId: string, pipelineId: string, reviewId: string, decision: ReviewDecision): Promise<ReviewItem>{
        await ownedPipeline(labId, pipelineId);
        const model = await findOrThrow(ReviewItemModel, { id: reviewId, pipelineId }, ReviewErrors.NotFound);
        if(model.state !== 'waiting') throw ReviewErrors.Decided();
        const note = decision.note.trim();
        if(decision.state === 'changes' && note === '') throw ReviewErrors.NoteMissing();
        const review = toReview(await Object.assign(model, { state: decision.state, note }).save());
        toLab(labId, 'review.changed', review);
        await this.#agents.setStatus(review.agentId, handOffOf(review.kind, decision.state));
        await this.#settle(pipelineId);
        eventBus.emit('review.decided', { labId, pipelineId, reviewId, agentId: review.agentId, kind: review.kind, state: decision.state, note });

        return review;
    }

    async request(pipelineId: string, input: NewReview): Promise<ReviewItem>{
        const pipeline = await pipelineModel(pipelineId);
        const agent = await agentOf(pipelineId, input.agentId);
        const review = toReview(await ReviewItemModel.create({ pipelineId, ...input, state: 'waiting', note: '', requestedAt: new Date() }).save());
        toLab(pipeline.labId, 'review.changed', review);
        await this.#agents.setStatus(agent.id, { status: 'waiting', task: agent.task });
        await this.#settle(pipelineId);
        if(pipeline.autopilot && review.kind !== 'paper') return this.decide(pipeline.labId, pipelineId, review.id, AUTOPILOT_DECISION);

        return review;
    }

    async approveWaiting(labId: string, pipelineId: string): Promise<void>{
        const waiting = await ReviewItemModel.find({ where: { pipelineId, state: 'waiting', kind: Not('paper') }, order: { requestedAt: 'ASC', id: 'ASC' } });
        for(const review of waiting) await this.decide(labId, pipelineId, review.id, AUTOPILOT_DECISION);
    }

    async #settle(pipelineId: string): Promise<void>{
        const pipeline = await pipelineModel(pipelineId);
        const waiting = await ReviewItemModel.find({ select: { kind: true }, where: { pipelineId, state: 'waiting' } });
        const current = pipeline.status === 'paused' ? pipeline.pausedFrom ?? 'running' : pipeline.status;
        const next = statusAfter(heldBy(waiting.map((review) => review.kind)), current);
        if(next !== current && next !== 'paused') await this.#pipelines.setStatus(pipelineId, next);
    }
}
