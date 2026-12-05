import AgentService from '@/modules/agents/services/agents';
import { CurrentLab } from '@/modules/labs/services/current-lab';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { Route, Status } from '@pollium/readable/http/Controller';
import { Body, IdParam } from '@pollium/readable/http/params';
import { SendMessageInput } from '@science/contracts/agents/domain';
import { agentRoutes } from '@science/contracts/agents/routes';

export default class AgentController extends AuthenticatedController{
    #agents = new AgentService();

    @Route(agentRoutes.list)
    list(@CurrentLab() labId: string, @IdParam('id') pipelineId: string){
        return this.#agents.listOf(labId, pipelineId);
    }

    @Route(agentRoutes.messages)
    messages(@CurrentLab() labId: string, @IdParam('id') pipelineId: string){
        return this.#agents.messagesOf(labId, pipelineId);
    }

    @Route(agentRoutes.send)
    @Status(201)
    send(@CurrentLab() labId: string, @IdParam('id') pipelineId: string, @Body() input: SendMessageInput){
        return this.#agents.send(labId, pipelineId, input);
    }
}
