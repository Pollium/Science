import { COMPACT_PROMPT } from '@/modules/fleet/services/prompts';
import { Llm, LoopMessage, QUIET_MS, unseen } from '@/modules/gateways/services/llm';
import PipelineService from '@/modules/pipelines/services/pipelines';

export interface Memory{
    summary: string;
    history: LoopMessage[];
}

interface Compaction extends Memory{
    llm: Llm;
    model: string;
    pipelineId: string;
    agentId: string;
}

const COMPACT_AT_CHARS = 120_000;
const KEPT_MESSAGES = 12;
const KEPT_CHARS = COMPACT_AT_CHARS / 2;
const SUMMARY_TOKENS = 1_500;
const QUOTED_CHARS = 1_500;
const RESUMED = 'Your earlier work in this pipeline is summarised in your instructions. Carry on from where you were.';

const pipelines = new PipelineService();

const quoted = (text: string): string => text.length <= QUOTED_CHARS ? text : `${text.slice(0, QUOTED_CHARS)} [cut]`;

const lineOf = (message: LoopMessage): string => {
    if(message.role === 'tool') return `A tool answered: ${quoted(message.content)}`;
    if(message.role === 'user') return `You were told: ${quoted(message.content)}`;
    if(message.role === 'system') return '';
    const calls = 'tool_calls' in message ? message.tool_calls.map((call) => ` You called ${call.function.name} with ${quoted(call.function.arguments)}.`).join('') : '';

    return `You wrote: ${quoted(message.content)}${calls}`;
};

const cutOf = (history: LoopMessage[]): number => {
    const sizes = history.map((message) => JSON.stringify(unseen(message)).length);
    const keptFrom = (index: number): number => sizes.slice(index).reduce((sum, size) => sum + size, 0);

    return history.findIndex((message, index) => index > 0 && message.role === 'assistant' && history.length - index <= KEPT_MESSAGES && keptFrom(index) <= KEPT_CHARS);
};

export const compacted = async ({ llm, model, pipelineId, agentId, summary, history }: Compaction): Promise<Memory> => {
    if(JSON.stringify(history.map(unseen)).length <= COMPACT_AT_CHARS) return { summary, history };
    const cut = cutOf(history);
    if(cut === -1) return { summary, history };
    const transcript = [summary === '' ? '' : `Your summary from before: ${summary}`, ...history.slice(0, cut).map(lineOf)].filter((line) => line !== '').join('\n\n');
    const answer = await llm.converse({ model, messages: [{ role: 'system', content: COMPACT_PROMPT }, { role: 'user', content: transcript }], maxTokens: SUMMARY_TOKENS, pipelineId, quietMs: QUIET_MS });
    await pipelines.addSpend(pipelineId, { agentId, ...answer.usage, computeHours: 0 });

    return { summary: answer.text, history: [{ role: 'user', content: RESUMED }, ...history.slice(cut)] };
};
