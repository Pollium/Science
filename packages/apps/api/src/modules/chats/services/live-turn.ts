import ChatTurn from '@/modules/chats/models/ChatTurn';
import { eventBus } from '@pollium/readable/events/EventBus';
import { Chat as ChatView, ChatTurn as TurnView } from '@science/contracts/chats/domain';
import { TurnFrame } from '@science/contracts/chats/routes';

declare global{
    interface EventMap{
        'chat.turn': TurnFrame;
        'chat.saved': ChatView;
    }
}

type TurnEdit = (turn: TurnView) => TurnView;

const TEXT_EVERY_MS = 100;

export default class LiveTurn{
    #chatId: string;
    #turn: TurnView;
    #sentAt = 0;
    #timer: ReturnType<typeof setTimeout> | undefined;

    constructor(chatId: string, turn: TurnView){
        this.#chatId = chatId;
        this.#turn = turn;
    }

    get turn(): TurnView{
        return this.#turn;
    }

    write(text: string){
        this.#turn = { ...this.#turn, text, state: 'writing' };
        if(this.#timer !== undefined) return;
        const wait = this.#sentAt + TEXT_EVERY_MS - Date.now();
        if(wait <= 0) this.#send();
        else this.#timer = setTimeout(() => this.#send(), wait);
    }

    show(edit: TurnEdit){
        this.#turn = edit(this.#turn);
        this.#send();
    }

    async save(edit: TurnEdit){
        this.#turn = edit(this.#turn);
        const { id, text, work, state } = this.#turn;
        await ChatTurn.update({ id }, { text, work, state });
        this.#send();
    }

    #send(){
        clearTimeout(this.#timer);
        this.#timer = undefined;
        this.#sentAt = Date.now();
        eventBus.emit('chat.turn', { chatId: this.#chatId, turn: this.#turn });
    }
}
