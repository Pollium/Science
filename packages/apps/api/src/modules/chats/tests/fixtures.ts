import { ChatOwner } from '@/modules/chats/contracts/owner';
import Chat from '@/modules/chats/models/Chat';
import ChatTurn from '@/modules/chats/models/ChatTurn';

export type Said = Pick<ChatTurn, 'role' | 'text' | 'files' | 'work' | 'state'>;

export const aChat = async ({ labId, researcherId }: ChatOwner, turns: Said[]): Promise<Chat> => {
    const chat = await Chat.create({ labId, researcherId, title: 'Stacking faults near melting', model: 'claude-opus-5-5', draft: null }).save();
    await ChatTurn.save(turns.map((turn, position) => ChatTurn.create({ ...turn, chatId: chat.id, position, intent: null })));

    return chat;
};
