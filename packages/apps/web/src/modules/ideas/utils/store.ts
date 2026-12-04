import { Idea, IdeaTurn } from '@science/contracts/ideas/domain';
import { parsed } from '@/shared/utils/json';
import typia from 'typia';

const KEY = 'science.ideas';

const parseIdeas = typia.json.createIsParse<Idea[]>();

const settle = (turn: IdeaTurn): IdeaTurn => turn.state === 'searching' || turn.state === 'writing' ? { ...turn, state: 'failed' } : turn;

const load = (): Idea[] => {
    try{
        const stored = localStorage.getItem(KEY);
        const found = stored === null ? null : parsed(parseIdeas, stored);

        return found === null ? [] : found.map((idea) => ({ ...idea, turns: idea.turns.map(settle) }));
    }catch{
        return [];
    }
};

let ideas = load();
const listeners = new Set<() => void>();

const save = () => {
    try{
        localStorage.setItem(KEY, JSON.stringify(ideas));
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

export const snapshot = (): Idea[] => ideas;

export const ideaOf = (id: string): Idea | undefined => ideas.find((idea) => idea.id === id);

export const putIdea = (idea: Idea) => {
    ideas = [idea, ...ideas.filter((entry) => entry.id !== idea.id)];
    emit();
};

export const updateIdea = (id: string, change: (idea: Idea) => Idea) => {
    ideas = ideas.map((idea) => idea.id === id ? change(idea) : idea);
    emit();
};

export const updateTurn = (id: string, turnId: string, change: (turn: IdeaTurn) => IdeaTurn) => updateIdea(id, (idea) => ({
    ...idea,
    turns: idea.turns.map((turn) => turn.id === turnId ? change(turn) : turn)
}));
