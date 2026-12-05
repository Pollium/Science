import { parsed } from '@/shared/utils/json';
import { Chat, ChatIntent, ChatSource, ChatTurn, TurnState, WorkStep } from '@science/contracts/chats/domain';
import typia from 'typia';

interface StoredSearch{
    query: string;
    sources: ChatSource[];
}

type StoredTurn = Omit<ChatTurn, 'intent' | 'work' | 'state'> & {
    intent?: ChatIntent | null;
    work?: WorkStep[];
    search?: StoredSearch | null;
    state: TurnState | 'searching';
};

type StoredChat = Omit<Chat, 'turns'> & { turns: StoredTurn[] };

const KEY = 'science.chats';

const parseChats = typia.json.createIsParse<StoredChat[]>();

const settleStep = (step: WorkStep): WorkStep => step.kind === 'note' ? step : {
    kind: 'tools',
    activities: step.activities.map((activity) => activity.state === 'running' ? { ...activity, state: 'failed' } : activity)
};

const workOf = (turn: StoredTurn): WorkStep[] => {
    if(turn.work !== undefined) return turn.work.map(settleStep);
    if(turn.search === undefined || turn.search === null || turn.search.sources.length === 0) return [];

    return [{ kind: 'tools', activities: [{ id: `${turn.id}-search`, tool: 'literature_search', subject: turn.search.query, state: 'done', sources: turn.search.sources }] }];
};

const turnOf = (turn: StoredTurn): ChatTurn => ({
    id: turn.id,
    role: turn.role,
    text: turn.text,
    files: turn.files,
    intent: turn.intent ?? null,
    work: workOf(turn),
    state: turn.state === 'done' || turn.state === 'failed' ? turn.state : 'failed',
    at: turn.at
});

const load = (): Chat[] => {
    try{
        const stored = localStorage.getItem(KEY);
        const found = stored === null ? null : parsed(parseChats, stored);

        return found === null ? [] : found.map((chat) => ({ ...chat, turns: chat.turns.map(turnOf) }));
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

export const renameChat = (id: string, title: string) => updateChat(id, (chat) => ({ ...chat, title }));

export const removeChat = (id: string) => {
    chats = chats.filter((chat) => chat.id !== id);
    emit();
};
