import LabService from '@/modules/labs/services/labs';
import BaseController, { Route, Status } from '@pollium/readable/http/Controller';
import { Body } from '@pollium/readable/http/params';
import { SignInInput } from '@science/contracts/labs/domain';
import { labRoutes } from '@science/contracts/labs/routes';

export default class SessionController extends BaseController{
    #labs = new LabService();

    @Route(labRoutes.signIn)
    @Status(201)
    signIn(@Body() input: SignInInput){
        return this.#labs.signIn(input);
    }
}
