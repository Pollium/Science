import ChatService from '@/modules/chats/services/chats';
import { ownedChat } from '@/modules/chats/services/owned';
import { CurrentLab } from '@/modules/labs/services/current-lab';
import { SocketAuthenticatedRoute } from '@pollium/readable/auth/guards';
import { CurrentUser } from '@pollium/readable/auth/params';
import { eventBus } from '@pollium/readable/events/EventBus';
import BaseGateway, { Channel, Connection, OnMessage, Payload } from '@pollium/readable/gateway/Gateway';
import { Middleware } from '@pollium/readable/http/middleware';
import { parseId } from '@pollium/readable/http/params';
import { WatchMessage, chatGateway } from '@science/contracts/chats/routes';

const roomOf = (chatId: string): string => `chat:${chatId}`;

@Channel(chatGateway.channel)
@Middleware(SocketAuthenticatedRoute)
export default class ChatGateway extends BaseGateway{
    #chats = new ChatService();

    constructor(){
        super();
        eventBus.on('chat.turn', (frame) => this.connections.sendToRoom(roomOf(frame.chatId), { type: 'chat.turn', data: frame }));
        eventBus.on('chat.saved', (chat) => this.connections.sendToRoom(roomOf(chat.id), { type: 'chat.saved', data: chat }));
    }

    @OnMessage('chat.watch')
    async watch(@CurrentLab() labId: string, @CurrentUser() researcherId: string, @Payload() message: WatchMessage, @Connection() connection: Connection){
        const owner = { labId, researcherId };
        const chatId = parseId(message.chatId);
        const chat = await this.#chats.read(owner, chatId);
        this.connections.join(connection, roomOf(chatId), () => ownedChat(owner, chatId));
        connection.send('chat.saved', chat);
    }

    @OnMessage('chat.leave')
    leave(@Payload() message: WatchMessage, @Connection() connection: Connection){
        this.connections.leave(connection, roomOf(parseId(message.chatId)));
    }
}
