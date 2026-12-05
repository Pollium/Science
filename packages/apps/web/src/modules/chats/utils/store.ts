import { Chat, ChatTurn } from '@science/contracts/chats/domain';
import { parsed } from '@/shared/utils/json';
import typia from 'typia';

const KEY = 'science.chats';

const parseChats = typia.json.createIsParse<Chat[]>();

const settle = (turn: ChatTurn): ChatTurn => turn.state === 'searching' || turn.state === 'writing' ? { ...turn, state: 'failed' } : turn;

const load = (): Chat[] => {
    try{
        const stored = localStorage.getItem(KEY);
        const found = stored === null ? null : parsed(parseChats, stored);

        return found === null ? [] : found.map((chat) => ({ ...chat, turns: chat.turns.map(settle) }));
    }catch{
        return [];
    }
};

let chats = load();
const listeners = new Set<() => void>();

const save = () => {
    try{
        localStorage.setItem(KEY, JSON.stringify(chats));
    }catch{
        return;
    }
};

const emit = () => {
    save();
    for(const listener of listeners) listener();
};

export const subscribe = (listener: () => void) => {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
};

export const snapshot = (): Chat[] => chats;

export const chatOf = (id: string): Chat | undefined => chats.find((chat) => chat.id === id);

export const putChat = (chat: Chat) => {
    chats = [chat, ...chats.filter((entry) => entry.id !== chat.id)];
    emit();
};

export const updateChat = (id: string, change: (chat: Chat) => Chat) => {
    chats = chats.map((chat) => chat.id === id ? change(chat) : chat);
    emit();
};

export const updateTurn = (id: string, turnId: string, change: (turn: ChatTurn) => ChatTurn) => updateChat(id, (chat) => ({
    ...chat,
    turns: chat.turns.map((turn) => turn.id === turnId ? change(turn) : turn)
}));
