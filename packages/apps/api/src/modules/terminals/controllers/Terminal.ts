import { CurrentLab } from '@/modules/labs/services/current-lab';
import TerminalService from '@/modules/terminals/services/terminals';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { Route } from '@pollium/readable/http/Controller';
import { IdParam } from '@pollium/readable/http/params';
import { terminalRoutes } from '@science/contracts/terminals/routes';

export default class TerminalController extends AuthenticatedController{
    #terminals = new TerminalService();

    @Route(terminalRoutes.list)
    list(@CurrentLab() labId: string, @IdParam('id') pipelineId: string){
        return this.#terminals.list(labId, pipelineId);
    }

    @Route(terminalRoutes.read)
    read(@CurrentLab() labId: string, @IdParam('id') id: string){
        return this.#terminals.read(labId, id);
    }

    @Route(terminalRoutes.kill)
    kill(@CurrentLab() labId: string, @IdParam('id') id: string){
        return this.#terminals.kill(labId, id);
    }
}
