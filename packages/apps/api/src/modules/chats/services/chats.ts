import { ChatOwner } from '@/modules/chats/contracts/owner';
import Chat from '@/modules/chats/models/Chat';
import ChatTurn from '@/modules/chats/models/ChatTurn';
import LeadQueue from '@/modules/chats/queues/LeadQueue';
import { titleOf } from '@/modules/chats/services/drafts';
import { isAnswering, turnsOf } from '@/modules/chats/services/turns';
import { chatOf, summaryOf } from '@/modules/chats/services/views';
import { advisoryLock, findOrThrow } from '@pollium/readable/database/queries';
import { Chat as ChatView, ChatModelInput, ChatSummary, RenameChatInput, StartChatInput, TurnInput } from '@science/contracts/chats/domain';
import { ChatErrors } from '@science/contracts/chats/errors';

const MAX_FILE_CHARS = 240_000;
const MAX_TITLE_CHARS = 120;
const CHAT_LOCK = 4_201;

const checkTurn = (turn: TurnInput) => {
    if(turn.text.trim() === '' && turn.files.length === 0) throw ChatErrors.EmptyTurn();
    const chars = turn.files.reduce((sum, file) => sum + file.text.length, 0);
    if(chars > MAX_FILE_CHARS) throw ChatErrors.FilesTooLarge();
};

const researcherTurn = (chatId: string, position: number, turn: TurnInput): ChatTurn => ChatTurn.create({
    chatId,
    position,
    role: 'researcher',
    text: turn.text,
    files: turn.files,
    intent: turn.intent,
    work: [],
    state: 'done'
});

const leadTurn = (chatId: string, position: number): ChatTurn => ChatTurn.create({
    chatId,
    position,
    role: 'lead',
    text: '',
    files: [],
    intent: null,
    work: [],
    state: 'working'
});

export default class ChatService{
    #leads = new LeadQueue();

    async list(owner: ChatOwner): Promise<ChatSummary[]>{
        const chats = await Chat.find({ where: { labId: owner.labId, researcherId: owner.researcherId }, order: { createdAt: 'DESC', id: 'DESC' } });

        return chats.map(summaryOf);
    }

    async read(owner: ChatOwner, id: string): Promise<ChatView>{
        return this.#viewOf(await this.owned(owner, id));
    }

    async start(owner: ChatOwner, input: StartChatInput): Promise<ChatView>{
        checkTurn(input);
        const chat = await Chat.create({ labId: owner.labId, researcherId: owner.researcherId, title: titleOf(input), model: input.model, draft: null }).save();
        await this.#answer(chat.id, input);

        return this.#viewOf(chat);
    }

    async send(owner: ChatOwner, id: string, input: TurnInput): Promise<ChatView>{
        checkTurn(input);
        const chat = await this.owned(owner, id);
        await this.#answer(chat.id, input);

        return this.#viewOf(chat);
    }

    async retry(owner: ChatOwner, id: string): Promise<ChatView>{
        const chat = await this.owned(owner, id);
        await this.#answer(chat.id, null);

        return this.#viewOf(chat);
    }

    async rename(owner: ChatOwner, id: string, input: RenameChatInput): Promise<ChatSummary>{
        const title = input.title.trim();
        if(title === '' || title.length > MAX_TITLE_CHARS) throw ChatErrors.InvalidTitle();
        const chat = await this.owned(owner, id);
        chat.title = title;

        return summaryOf(await chat.save());
    }

    async chooseModel(owner: ChatOwner, id: string, input: ChatModelInput): Promise<ChatView>{
        const chat = await this.owned(owner, id);
        chat.model = input.model;

        return this.#viewOf(await chat.save());
    }

    async remove(owner: ChatOwner, id: string){
        await (await this.owned(owner, id)).remove();
    }

    owned(owner: ChatOwner, id: string): Promise<Chat>{
        return findOrThrow(Chat, { id, labId: owner.labId, researcherId: owner.researcherId }, ChatErrors.NotFound);
    }

    async #viewOf(chat: Chat): Promise<ChatView>{
        return chatOf(chat, await turnsOf(chat.id));
    }

    async #answer(chatId: string, turn: TurnInput | null){
        const lead = await this.#append(chatId, turn);
        try{
            await this.#leads.add({ chatId, turnId: lead.id });
        }catch(error){
            await ChatTurn.update({ id: lead.id }, { state: 'failed' });
            throw error;
        }
    }

    #append(chatId: string, turn: TurnInput | null): Promise<ChatTurn>{
        return Chat.getRepository().manager.transaction(async (manager) => {
            await advisoryLock(manager, CHAT_LOCK, chatId);
            const turns = await manager.findBy(ChatTurn, { chatId });
            if(turns.some(isAnswering)) throw ChatErrors.Busy();
            const next = turns.reduce((last, each) => Math.max(last, each.position + 1), 0);
            if(turn === null) await manager.delete(ChatTurn, { chatId, state: 'failed' });
            const lead = leadTurn(chatId, turn === null ? next : next + 1);
            await manager.save(turn === null ? [lead] : [researcherTurn(chatId, next, turn), lead]);

            return lead;
        });
    }
}
