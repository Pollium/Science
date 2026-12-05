import { CurrentLab } from '@/modules/labs/services/current-lab';
import CommentService from '@/modules/reviews/services/comments';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { Route } from '@pollium/readable/http/Controller';
import { Body, IdParam } from '@pollium/readable/http/params';
import { CommentDecisionInput } from '@science/contracts/reviews/domain';
import { reviewRoutes } from '@science/contracts/reviews/routes';

export default class CommentController extends AuthenticatedController{
    #comments = new CommentService();

    @Route(reviewRoutes.comments)
    list(@CurrentLab() labId: string, @IdParam('id') pipelineId: string){
        return this.#comments.listOf(labId, pipelineId);
    }

    @Route(reviewRoutes.decideComment)
    decide(@CurrentLab() labId: string, @IdParam('id') pipelineId: string, @IdParam('commentId') commentId: string, @Body() input: CommentDecisionInput){
        return this.#comments.decide(labId, pipelineId, commentId, input);
    }
}
