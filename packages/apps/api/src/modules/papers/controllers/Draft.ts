import { CurrentLab } from '@/modules/labs/services/current-lab';
import DraftService from '@/modules/papers/services/drafts';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { Route } from '@pollium/readable/http/Controller';
import { IdParam } from '@pollium/readable/http/params';
import { paperRoutes } from '@science/contracts/papers/routes';

export default class DraftController extends AuthenticatedController{
    #drafts = new DraftService();

    @Route(paperRoutes.drafts)
    list(@CurrentLab() labId: string, @IdParam('id') pipelineId: string){
        return this.#drafts.listOf(labId, pipelineId);
    }
}
