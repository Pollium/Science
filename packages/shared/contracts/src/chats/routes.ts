import { gateway } from '@pollium/readable-contracts/gateway';
import { del, get, post, put } from '@pollium/readable-contracts/routing';
import { Chat, ChatModelInput, ChatSummary, ChatTurn, RenameChatInput, StartChatInput, TurnInput } from './domain';

export const chatRoutes = {
    list: get<ChatSummary[]>('/chats'),
    read: get<Chat>('/chats/:id'),
    start: post<StartChatInput, Chat>('/chats'),
    send: post<TurnInput, Chat>('/chats/:id/turns'),
    retry: post<never, Chat>('/chats/:id/retry'),
    rename: put<RenameChatInput, ChatSummary>('/chats/:id/title'),
    chooseModel: put<ChatModelInput, Chat>('/chats/:id/model'),
    remove: del('/chats/:id')
};

export interface TurnFrame{
    chatId: string;
    turn: ChatTurn;
}

export interface WatchMessage{
    chatId: string;
}

export interface ChatFrames{
    'chat.turn': TurnFrame;
    'chat.saved': Chat;
}

export interface ChatMessages{
    'chat.watch': WatchMessage;
    'chat.leave': WatchMessage;
}

export const chatGateway = gateway<ChatFrames, ChatMessages>('/live/chats');
