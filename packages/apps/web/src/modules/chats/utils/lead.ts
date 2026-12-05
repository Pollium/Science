import { INTENT_PROMPT, LEAD_PROMPT } from '@/modules/chats/utils/prompts';
import { chatOf, putChat, updateChat, updateTurn } from '@/modules/chats/utils/store';
import { TOOLS, runTool, subjectOf, toolOf } from '@/modules/chats/utils/tools';
import { ChatMessage, LoopMessage, ToolCall, converse } from '@/shared/utils/gateway';
import { parsed } from '@/shared/utils/json';
import { Chat, ChatFile, ChatIntent, ChatSource, ChatTurn, PipelineDraft, ToolActivity, ToolState, WorkStep } from '@science/contracts/chats/domain';
import typia from 'typia';

export interface ResearcherTurn{
    text: string;
    files: ChatFile[];
    intent: ChatIntent | null;
}

const REPLY_TOKENS = 2_400;
const MAX_ROUNDS = 6;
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

export const sourcesOf = (chat: Chat): ChatSource[] => {
    const all = chat.turns.flatMap((turn) => turn.work.flatMap((step) => step.kind === 'tools' ? step.activities.flatMap((activity) => activity.sources) : []));

    return all.filter((source, index) => all.findIndex((entry) => entry.url === source.url) === index);
};

const contentOf = (turn: ChatTurn): string => {
    const files = turn.files.map((file) => file.text === '' ? `The researcher attached ${file.name}. Its text is not available here.` : `The researcher attached ${file.name}.\n\n${file.text}`);

    return [turn.text, ...files].filter((part) => part !== '').join('\n\n');
};

const historyOf = (chat: Chat): ChatMessage[] => chat.turns
    .filter((turn) => turn.role === 'researcher' || turn.state === 'done')
    .map((turn) => ({ role: turn.role === 'researcher' ? 'user' : 'assistant', content: contentOf(turn) }));

const promptOf = (chat: Chat): string => {
    const intent = chat.turns.findLast((turn) => turn.role === 'researcher')?.intent ?? null;

    return intent === null ? LEAD_PROMPT : `${LEAD_PROMPT}\n\n${INTENT_PROMPT[intent]}`;
};

const activityOf = (call: ToolCall): ToolActivity[] => {
    const tool = toolOf(call);

    return tool === null ? [] : [{ id: call.id, tool, subject: subjectOf(call), state: 'running', sources: [] }];
};

const withStep = (work: WorkStep[], step: WorkStep): WorkStep[] => {
    const last = work.at(-1);
    if(step.kind === 'tools' && last?.kind === 'tools') return [...work.slice(0, -1), { kind: 'tools', activities: [...last.activities, ...step.activities] }];

    return [...work, step];
};

const settleActivity = (work: WorkStep[], id: string, state: ToolState, change: Partial<ToolActivity>): WorkStep[] => work.map((step) => step.kind === 'note' ? step : {
    kind: 'tools',
    activities: step.activities.map((activity) => activity.id === id ? { ...activity, ...change, state } : activity)
});

const reply = async (chatId: string) => {
    const chat = chatOf(chatId);
    if(chat === undefined) return;
    const turnId = crypto.randomUUID();
    const messages: LoopMessage[] = [{ role: 'system', content: promptOf(chat) }, ...historyOf(chat)];
    const change = (edit: (turn: ChatTurn) => ChatTurn) => updateTurn(chatId, turnId, edit);
    updateChat(chatId, (current) => ({ ...current, turns: [...current.turns, { id: turnId, role: 'lead', text: '', files: [], intent: null, work: [], state: 'working', at: now() }] }));
    try{
        for(let round = 0; round < MAX_ROUNDS; round++){
            const tools = round === MAX_ROUNDS - 1 ? [] : TOOLS;
            const answer = await converse(chat.model, messages, tools, REPLY_TOKENS, (partial) => change((turn) => ({ ...turn, text: partial, state: 'writing' })));
            if(answer.calls.length === 0){
                const draft = draftOf(answer.text);
                updateChat(chatId, (current) => ({
                    ...current,
                    title: draft?.title ?? current.title,
                    draft: draft ?? current.draft,
                    turns: current.turns.map((turn) => turn.id === turnId ? { ...turn, text: answer.text, state: 'done' } : turn)
                }));

                return;
            }
            const note = answer.text.trim();
            const activities = answer.calls.flatMap(activityOf);
            change((turn) => {
                const noted = note === '' ? turn.work : withStep(turn.work, { kind: 'note', text: note });

                return { ...turn, text: '', state: 'working', work: activities.length === 0 ? noted : withStep(noted, { kind: 'tools', activities }) };
            });
            messages.push({ role: 'assistant', content: answer.text, tool_calls: answer.calls });
            const results = await Promise.all(answer.calls.map(async (call): Promise<LoopMessage> => {
                const result = await runTool(call);
                change((turn) => ({ ...turn, work: settleActivity(turn.work, call.id, result.isDone ? 'done' : 'failed', { sources: result.sources }) }));

                return { role: 'tool', tool_call_id: call.id, content: result.content };
            }));
            messages.push(...results);
        }
        change((turn) => ({ ...turn, state: 'failed' }));
    }catch{
        change((turn) => ({ ...turn, state: 'failed' }));
    }
};

const researcherTurn = (turn: ResearcherTurn): ChatTurn => ({ id: crypto.randomUUID(), role: 'researcher', text: turn.text, files: turn.files, intent: turn.intent, work: [], state: 'done', at: now() });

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
