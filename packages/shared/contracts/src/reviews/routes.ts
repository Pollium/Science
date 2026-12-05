import { get, post } from '@pollium/readable-contracts/routing';
import { CommentDecisionInput, PaperComment, ReviewDecision, ReviewItem } from './domain';

export const reviewRoutes = {
    list: get<ReviewItem[]>('/reviews'),
    ofPipeline: get<ReviewItem[]>('/pipelines/:id/reviews'),
    decide: post<ReviewDecision, ReviewItem>('/pipelines/:id/reviews/:reviewId/decision'),
    comments: get<PaperComment[]>('/pipelines/:id/comments'),
    decideComment: post<CommentDecisionInput, PaperComment>('/pipelines/:id/comments/:commentId/decision')
};
