import { CurrentLab } from '@/modules/labs/services/current-lab';
import ReviewService from '@/modules/reviews/services/reviews';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { Route } from '@pollium/readable/http/Controller';
import { Body, IdParam } from '@pollium/readable/http/params';
import { ReviewDecision } from '@science/contracts/reviews/domain';
import { reviewRoutes } from '@science/contracts/reviews/routes';

export default class ReviewController extends AuthenticatedController{
    #reviews = new ReviewService();

    @Route(reviewRoutes.list)
    list(@CurrentLab() labId: string){
        return this.#reviews.list(labId);
    }

    @Route(reviewRoutes.ofPipeline)
    ofPipeline(@CurrentLab() labId: string, @IdParam('id') pipelineId: string){
        return this.#reviews.listOf(labId, pipelineId);
    }

    @Route(reviewRoutes.decide)
    decide(@CurrentLab() labId: string, @IdParam('id') pipelineId: string, @IdParam('reviewId') reviewId: string, @Body() decision: ReviewDecision){
        return this.#reviews.decide(labId, pipelineId, reviewId, decision);
    }
}
