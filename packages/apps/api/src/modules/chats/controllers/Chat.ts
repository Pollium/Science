import { CurrentLab } from '@/modules/labs/services/current-lab';
import ChatService from '@/modules/chats/services/chats';
import { AuthenticatedController } from '@pollium/readable/auth/guards';
import { CurrentUser } from '@pollium/readable/auth/params';
import { Route, Status } from '@pollium/readable/http/Controller';
import { Body, IdParam } from '@pollium/readable/http/params';
import { ChatModelInput, RenameChatInput, StartChatInput, TurnInput } from '@science/contracts/chats/domain';
import { chatRoutes } from '@science/contracts/chats/routes';

const TURN_BODY_BYTES = 4_194_304;

export default class ChatController extends AuthenticatedController{
    #chats = new ChatService();

    @Route(chatRoutes.list)
    list(@CurrentLab() labId: string, @CurrentUser() researcherId: string){
        return this.#chats.list({ labId, researcherId });
    }

    @Route(chatRoutes.read)
    read(@CurrentLab() labId: string, @CurrentUser() researcherId: string, @IdParam('id') id: string){
        return this.#chats.read({ labId, researcherId }, id);
    }

    @Route(chatRoutes.start, { bodyLimit: TURN_BODY_BYTES })
    @Status(201)
    start(@CurrentLab() labId: string, @CurrentUser() researcherId: string, @Body() input: StartChatInput){
        return this.#chats.start({ labId, researcherId }, input);
    }

    @Route(chatRoutes.send, { bodyLimit: TURN_BODY_BYTES })
    send(@CurrentLab() labId: string, @CurrentUser() researcherId: string, @IdParam('id') id: string, @Body() input: TurnInput){
        return this.#chats.send({ labId, researcherId }, id, input);
    }

    @Route(chatRoutes.retry)
    retry(@CurrentLab() labId: string, @CurrentUser() researcherId: string, @IdParam('id') id: string){
        return this.#chats.retry({ labId, researcherId }, id);
    }

    @Route(chatRoutes.rename)
    rename(@CurrentLab() labId: string, @CurrentUser() researcherId: string, @IdParam('id') id: string, @Body() input: RenameChatInput){
        return this.#chats.rename({ labId, researcherId }, id, input);
    }

    @Route(chatRoutes.chooseModel)
    chooseModel(@CurrentLab() labId: string, @CurrentUser() researcherId: string, @IdParam('id') id: string, @Body() input: ChatModelInput){
        return this.#chats.chooseModel({ labId, researcherId }, id, input);
    }

    @Route(chatRoutes.remove)
    remove(@CurrentLab() labId: string, @CurrentUser() researcherId: string, @IdParam('id') id: string){
        return this.#chats.remove({ labId, researcherId }, id);
    }
}
