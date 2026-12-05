import { CurrentLab } from '@/modules/labs/services/current-lab';
import LiteratureService from '@/modules/literature/services/literature';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { Route } from '@pollium/readable/http/Controller';
import { IdParam } from '@pollium/readable/http/params';
import { literatureRoutes } from '@science/contracts/literature/routes';

export default class LiteratureController extends AuthenticatedController{
    #literature = new LiteratureService();

    @Route(literatureRoutes.papers)
    papers(@CurrentLab() labId: string, @IdParam('id') pipelineId: string){
        return this.#literature.papersOf(labId, pipelineId);
    }

    @Route(literatureRoutes.questions)
    questions(@CurrentLab() labId: string, @IdParam('id') pipelineId: string){
        return this.#literature.questionsOf(labId, pipelineId);
    }

    @Route(literatureRoutes.choose)
    choose(@CurrentLab() labId: string, @IdParam('id') pipelineId: string, @IdParam('questionId') questionId: string){
        return this.#literature.choose(labId, pipelineId, questionId);
    }
}
