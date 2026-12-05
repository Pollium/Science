import Chat from '@/modules/chats/models/Chat';
import ChatTurn from '@/modules/chats/models/ChatTurn';
import { draftOf } from '@/modules/chats/services/drafts';
import LiveTurn from '@/modules/chats/services/live-turn';
import { INTENT_PROMPT, LEAD_PROMPT } from '@/modules/chats/services/prompts';
import LeadTools, { TOOLS } from '@/modules/chats/services/tools';
import { isAnswering, turnsOf } from '@/modules/chats/services/turns';
import { chatOf, turnOf } from '@/modules/chats/services/views';
import { Answer, ChatMessage, LoopMessage, llmFor } from '@/modules/gateways/services/llm';
import { logger } from '@pollium/readable/app/logger';
import { eventBus } from '@pollium/readable/events/EventBus';
import { ChatTurn as TurnView, ToolActivity, ToolState, WorkStep } from '@science/contracts/chats/domain';

const REPLY_TOKENS = 2_400;
const MAX_ROUNDS = 6;

const contentOf = (turn: ChatTurn): string => {
    const files = turn.files.map((file) => file.text === '' ? `The researcher attached ${file.name}. Its text is not available here.` : `The researcher attached ${file.name}.\n\n${file.text}`);

    return [turn.text, ...files].filter((part) => part !== '').join('\n\n');
};

const historyOf = (turns: ChatTurn[]): ChatMessage[] => turns
    .filter((turn) => turn.role === 'researcher' || turn.state === 'done')
    .map((turn) => ({ role: turn.role === 'researcher' ? 'user' : 'assistant', content: contentOf(turn) }));

const promptOf = (turns: ChatTurn[]): string => {
    const intent = turns.findLast((turn) => turn.role === 'researcher')?.intent ?? null;

    return intent === null ? LEAD_PROMPT : `${LEAD_PROMPT}\n\n${INTENT_PROMPT[intent]}`;
};

const withStep = (work: WorkStep[], step: WorkStep): WorkStep[] => {
    const last = work.at(-1);
    if(step.kind === 'tools' && last?.kind === 'tools') return [...work.slice(0, -1), { kind: 'tools', activities: [...last.activities, ...step.activities] }];

    return [...work, step];
};

const withNote = (work: WorkStep[], text: string): WorkStep[] => {
    const note = text.trim();

    return note === '' ? work : withStep(work, { kind: 'note', text: note });
};

const settleActivity = (work: WorkStep[], id: string, state: ToolState, change: Partial<ToolActivity>): WorkStep[] => work.map((step) => step.kind === 'note' ? step : {
    kind: 'tools',
    activities: step.activities.map((activity) => activity.id === id ? { ...activity, ...change, state } : activity)
});

const restarted = (turn: TurnView): TurnView => ({ ...turn, text: '', work: [], state: 'working' });

export default class LeadService{
    async reply(chatId: string, turnId: string){
        const chat = await Chat.findOneBy({ id: chatId });
        const turns = await turnsOf(chatId);
        const index = turns.findIndex((turn) => turn.id === turnId);
        const turn = turns[index];
        if(chat === null || turn === undefined || !isAnswering(turn)) return;
        const live = new LiveTurn(chatId, turnOf(turn));
        await live.save(restarted);
        try{
            const text = await this.#rounds(chat, turns.slice(0, index), live);
            if(text === null) await live.save((current) => ({ ...current, state: 'failed' }));
            else await this.#finish(chat, live, text);
        }catch(error){
            logger.error('Chat::LeadFailed', error, { chatId, turnId });
            await live.save((current) => ({ ...current, state: 'failed' }));
        }
    }

    async #rounds(chat: Chat, earlier: ChatTurn[], live: LiveTurn): Promise<string | null>{
        const llm = await llmFor(chat.labId);
        const tools = new LeadTools(chat.labId, llm);
        const messages: LoopMessage[] = [{ role: 'system', content: promptOf(earlier) }, ...historyOf(earlier)];
        for(let round = 0; round < MAX_ROUNDS; round++){
            const answer = await llm.converse({
                model: chat.model,
                messages,
                tools: round === MAX_ROUNDS - 1 ? [] : TOOLS,
                maxTokens: REPLY_TOKENS,
                onText: (text) => live.write(text)
            });
            if(answer.calls.length === 0) return answer.text;
            messages.push({ role: 'assistant', content: answer.text, tool_calls: answer.calls }, ...await this.#work(answer, live, tools));
        }

        return null;
    }

    async #work(answer: Answer, live: LiveTurn, tools: LeadTools): Promise<LoopMessage[]>{
        const activities = (await Promise.all(answer.calls.map((call) => tools.activityOf(call)))).flat();
        await live.save((turn) => {
            const noted = withNote(turn.work, answer.text);

            return { ...turn, text: '', state: 'working', work: activities.length === 0 ? noted : withStep(noted, { kind: 'tools', activities }) };
        });
        const results = await Promise.all(answer.calls.map(async (call): Promise<LoopMessage> => {
            const result = await tools.run(call);
            live.show((turn) => ({ ...turn, work: settleActivity(turn.work, call.id, result.isDone ? 'done' : 'failed', { sources: result.sources }) }));

            return { role: 'tool', tool_call_id: call.id, content: result.content };
        }));
        await live.save((turn) => turn);

        return results;
    }

    async #finish(chat: Chat, live: LiveTurn, text: string){
        const draft = draftOf(text);
        if(draft !== null) await Chat.update({ id: chat.id }, { title: draft.title, draft });
        await live.save((turn) => ({ ...turn, text, state: 'done' }));
        const saved = await Chat.findOneBy({ id: chat.id });
        if(saved !== null) eventBus.emit('chat.saved', chatOf(saved, await turnsOf(chat.id)));
    }
}
