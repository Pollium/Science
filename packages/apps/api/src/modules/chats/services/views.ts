import Chat from '@/modules/chats/models/Chat';
import ChatTurn from '@/modules/chats/models/ChatTurn';
import { Chat as ChatView, ChatSummary, ChatTurn as TurnView } from '@science/contracts/chats/domain';

export const turnOf = (turn: ChatTurn): TurnView => ({
    id: turn.id,
    role: turn.role,
    text: turn.text,
    files: turn.files,
    intent: turn.intent,
    work: turn.work,
    state: turn.state,
    at: turn.createdAt.toISOString()
});

export const summaryOf = (chat: Chat): ChatSummary => ({
    id: chat.id,
    title: chat.title,
    createdAt: chat.createdAt.toISOString()
});

export const chatOf = (chat: Chat, turns: ChatTurn[]): ChatView => ({
    id: chat.id,
    title: chat.title,
    model: chat.model,
    turns: turns.map(turnOf),
    draft: chat.draft,
    createdAt: chat.createdAt.toISOString()
});
