import { AgentMessage } from '@science/contracts/agents/domain';

export interface Headline{
    head: string;
    rest: string;
}

export type MessageFilter = 'all' | 'open' | 'handoff' | 'finding';

interface FilterChoice{
    id: MessageFilter;
    label: string;
    empty: string;
}

const ABBREVIATIONS = new Set(['e.g', 'i.e', 'fig', 'figs', 'eq', 'eqs', 'vs', 'cf', 'approx', 'sec', 'ref', 'refs', 'al', 'resp', 'incl']);
const SENTENCE_END = /[.!?]+(?=\s|$)/g;
const SENTENCE_START = /^[A-Z`'"([\d]/;
const MIN_HEAD = 24;
const MAX_HEAD = 200;

export const MESSAGE_FILTERS: FilterChoice[] = [
    { id: 'all', label: 'All', empty: 'No messages yet.' },
    { id: 'open', label: 'Open', empty: 'Nothing is waiting for an answer.' },
    { id: 'handoff', label: 'Handoffs', empty: 'No handoffs yet.' },
    { id: 'finding', label: 'Findings', empty: 'No findings yet.' }
];

const pairOf = (message: AgentMessage): string => [message.fromId, message.toId].sort().join('~');

export const unansweredOf = (messages: AgentMessage[]): Set<string> => {
    const lastOfPair = new Map<string, AgentMessage>();
    for(const message of messages) lastOfPair.set(pairOf(message), message);

    return new Set([...lastOfPair.values()].filter((message) => message.kind === 'question' || message.kind === 'objection').map((message) => message.id));
};

export const filterMessages = (messages: AgentMessage[], filter: MessageFilter): AgentMessage[] => {
    if(filter === 'all') return messages;
    if(filter === 'open'){
        const open = unansweredOf(messages);

        return messages.filter((message) => open.has(message.id));
    }

    return messages.filter((message) => message.kind === filter);
};

const sentenceOf = (line: string): number => {
    for(const match of line.matchAll(SENTENCE_END)){
        const word = /([A-Za-z.]+)$/.exec(line.slice(0, match.index))?.[1]?.toLowerCase();
        if(word !== undefined && ABBREVIATIONS.has(word)) continue;
        const end = match.index + match[0].length;
        const next = line.slice(end).trim();
        if(next === '' || SENTENCE_START.test(next)) return end;
    }

    return line.length;
};

export const headlineOf = (body: string): Headline => {
    const text = body.trim();
    const lineEnd = text.indexOf('\n');
    const line = lineEnd === -1 ? text : text.slice(0, lineEnd);
    let end = sentenceOf(line);
    while(end < MIN_HEAD && end < line.length){
        const next = end + sentenceOf(line.slice(end));
        if(next > MAX_HEAD) break;
        end = next;
    }

    return { head: text.slice(0, end).trim(), rest: text.slice(end).trim() };
};
