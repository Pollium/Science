import { toPipeline } from '@/modules/pipelines/services/live';
import { ownedPipeline, pipelineModel } from '@/modules/pipelines/services/owned';
import PaperCommentModel from '@/modules/reviews/models/PaperComment';
import { findOrThrow, nextPosition } from '@pollium/readable/database/queries';
import { eventBus } from '@pollium/readable/events/EventBus';
import { CommentAuthor, CommentDecision, CommentDecisionInput, PaperComment } from '@science/contracts/reviews/domain';
import { ReviewErrors } from '@science/contracts/reviews/errors';

export interface NewComment{
    author: CommentAuthor;
    file: string;
    from: number;
    to: number;
    body: string;
    proposal: string;
    isRewrite: boolean;
}

export interface CommentDecided{
    labId: string;
    pipelineId: string;
    commentId: string;
    decision: CommentDecision;
}

declare global{
    interface EventMap{
        'comment.decided': CommentDecided;
    }
}

const AUTOPILOT_DECISION: CommentDecisionInput = { decision: 'approved' };

const toComment = (comment: PaperCommentModel): PaperComment => ({
    id: comment.id,
    pipelineId: comment.pipelineId,
    author: comment.author,
    file: comment.file,
    from: comment.from,
    to: comment.to,
    body: comment.body,
    proposal: comment.proposal,
    isRewrite: comment.isRewrite,
    decision: comment.decision
});

const saved = async (model: PaperCommentModel): Promise<PaperComment> => {
    const comment = toComment(await model.save());
    toPipeline(comment.pipelineId, 'comment.changed', comment);

    return comment;
};

export default class CommentService{
    async listOf(labId: string, pipelineId: string): Promise<PaperComment[]>{
        await ownedPipeline(labId, pipelineId);
        const comments = await PaperCommentModel.find({ where: { pipelineId }, order: { position: 'ASC' } });

        return comments.map(toComment);
    }

    async decide(labId: string, pipelineId: string, commentId: string, input: CommentDecisionInput): Promise<PaperComment>{
        await ownedPipeline(labId, pipelineId);
        const model = await findOrThrow(PaperCommentModel, { id: commentId, pipelineId }, ReviewErrors.CommentNotFound);
        const comment = await saved(Object.assign(model, { decision: input.decision }));
        eventBus.emit('comment.decided', { labId, pipelineId, commentId, decision: input.decision });

        return comment;
    }

    async add(pipelineId: string, input: NewComment): Promise<PaperComment>{
        const position = await nextPosition(PaperCommentModel, { pipelineId });
        const comment = await saved(PaperCommentModel.create({ pipelineId, ...input, decision: 'open', position }));
        const { labId, autopilot } = await pipelineModel(pipelineId);

        return autopilot ? this.decide(labId, pipelineId, comment.id, AUTOPILOT_DECISION) : comment;
    }

    async approveOpen(labId: string, pipelineId: string): Promise<void>{
        const open = await PaperCommentModel.find({ where: { pipelineId, decision: 'open' }, order: { position: 'ASC' } });
        for(const comment of open) await this.decide(labId, pipelineId, comment.id, AUTOPILOT_DECISION);
    }
}
