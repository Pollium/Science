import { ChatMessage, Grounded, complete, search, stream } from '@/modules/chats/utils/gateway';
import { LEAD_PROMPT, SEARCH_PROMPT } from '@/modules/chats/utils/prompts';
import { chatOf, putChat, updateChat, updateTurn } from '@/modules/chats/utils/store';
import { parsed } from '@/shared/utils/json';
import { Chat, ChatFile, ChatTurn, PipelineDraft } from '@science/contracts/chats/domain';
import typia from 'typia';

export interface ResearcherTurn{
    text: string;
    files: ChatFile[];
}

const SEARCH_MODEL = 'claude-sonnet-5-5';
const SEARCH_TOKENS = 60;
const REPLY_TOKENS = 2_400;
const MAX_SOURCES = 6;
const MAX_SNIPPETS = 2;
const TITLE_CHARS = 64;
const FENCE = '```pipeline';
const BLOCK = /```pipeline\s*([\s\S]*?)```/g;

const parseDraft = typia.json.createIsParse<PipelineDraft>();

const now = (): string => new Date().toISOString();

const titleOf = (text: string): string => {
    const line = text.split('\n')[0].trim();
    if(line.length <= TITLE_CHARS) return line === '' ? 'New chat' : line;

    return `${line.slice(0, line.lastIndexOf(' ', TITLE_CHARS))}…`;
};

export const proseOf = (text: string): string => {
    const start = text.indexOf(FENCE);

    return (start === -1 ? text : text.slice(0, start)).trim();
};

export const draftOf = (text: string): PipelineDraft | null => {
    const block = [...text.matchAll(BLOCK)].at(-1)?.[1] ?? '';
    const object = block.slice(block.indexOf('{'), block.lastIndexOf('}') + 1);

    return object === '' ? null : parsed(parseDraft, object);
};

const contentOf = (turn: ChatTurn): string => {
    const files = turn.files.map((file) => file.text === '' ? `The researcher attached ${file.name}. Its text is not available here.` : `The researcher attached ${file.name}.\n\n${file.text}`);

    return [turn.text, ...files].filter((part) => part !== '').join('\n\n');
};

const historyOf = (chat: Chat): ChatMessage[] => chat.turns
    .filter((turn) => turn.role === 'researcher' || turn.state === 'done')
    .map((turn) => ({ role: turn.role === 'researcher' ? 'user' : 'assistant', content: contentOf(turn) }));

const resultsOf = (query: string, results: Grounded[]): string => [
    `Search results for "${query}", the only papers you may cite besides the researcher's files.`,
    ...results.map((result, index) => `[${index + 1}] ${result.title}\n${result.url}\n${result.snippets.slice(0, MAX_SNIPPETS).join(' ')}`)
].join('\n\n');

const queryOf = async (history: ChatMessage[]): Promise<string> => {
    const answer = (await complete(SEARCH_MODEL, [{ role: 'system', content: SEARCH_PROMPT }, ...history], SEARCH_TOKENS)).trim().replace(/^"|"$/g, '');

    return answer === '' || answer.toUpperCase() === 'NONE' ? '' : answer;
};

const reply = async (chatId: string) => {
    const chat = chatOf(chatId);
    if(chat === undefined) return;
    const turnId = crypto.randomUUID();
    const history = historyOf(chat);
    updateChat(chatId, (current) => ({ ...current, turns: [...current.turns, { id: turnId, role: 'lead', text: '', files: [], search: null, state: 'searching', at: now() }] }));
    try{
        const query = await queryOf(history);
        const results = query === '' ? [] : (await search(query)).slice(0, MAX_SOURCES);
        updateTurn(chatId, turnId, (turn) => ({ ...turn, state: 'writing', search: query === '' ? null : { query, sources: results.map((result) => ({ url: result.url, title: result.title })) } }));
        const system = results.length === 0 ? LEAD_PROMPT : `${LEAD_PROMPT}\n\n${resultsOf(query, results)}`;
        const text = await stream(chat.model, [{ role: 'system', content: system }, ...history], REPLY_TOKENS, (partial) => updateTurn(chatId, turnId, (turn) => ({ ...turn, text: partial })));
        const draft = draftOf(text);
        updateChat(chatId, (current) => ({
            ...current,
            title: draft?.title ?? current.title,
            draft: draft ?? current.draft,
            turns: current.turns.map((turn) => turn.id === turnId ? { ...turn, text, state: 'done' } : turn)
        }));
    }catch{
        updateTurn(chatId, turnId, (turn) => ({ ...turn, state: 'failed' }));
    }
};

const researcherTurn = (turn: ResearcherTurn): ChatTurn => ({ id: crypto.randomUUID(), role: 'researcher', text: turn.text, files: turn.files, search: null, state: 'done', at: now() });

export const startChat = (turn: ResearcherTurn, model: string): string => {
    const id = crypto.randomUUID();
    putChat({ id, title: titleOf(turn.text === '' ? turn.files[0]?.name ?? '' : turn.text), model, turns: [researcherTurn(turn)], draft: null, createdAt: now() });
    void reply(id);

    return id;
};

export const sendTurn = (chatId: string, turn: ResearcherTurn) => {
    updateChat(chatId, (chat) => ({ ...chat, turns: [...chat.turns, researcherTurn(turn)] }));
    void reply(chatId);
};

export const retry = (chatId: string) => {
    updateChat(chatId, (chat) => ({ ...chat, turns: chat.turns.filter((turn) => turn.state !== 'failed') }));
    void reply(chatId);
};

export const chooseModel = (chatId: string, model: string) => updateChat(chatId, (chat) => ({ ...chat, model }));
