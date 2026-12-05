import LabService from '@/modules/labs/services/labs';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { CurrentUser } from '@pollium/readable/auth/params';
import { Route } from '@pollium/readable/http/Controller';
import { labRoutes } from '@science/contracts/labs/routes';

export default class MeController extends AuthenticatedController{
    #labs = new LabService();

    @Route(labRoutes.me)
    me(@CurrentUser() researcherId: string){
        return this.#labs.me(researcherId);
    }
}
