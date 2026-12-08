import { recordEntries } from '@/modules/analytics/services/usage';
import Gateway from '@/modules/gateways/models/Gateway';
import { keyOf, serverAccess } from '@/modules/gateways/services/credentials';
import { UsageMetric } from '@science/contracts/analytics/domain';
import typia from 'typia';

export interface ChatMessage{
    role: 'system' | 'user' | 'assistant';
    content: string;
}

export interface ToolCall{
    id: string;
    type: 'function';
    function: { name: string; arguments: string };
}

export interface Picture{
    mediaType: string;
    data: string;
}

export type LoopMessage =
    | ChatMessage
    | { role: 'user'; content: string; pictures: Picture[] }
    | { role: 'assistant'; content: string; tool_calls: ToolCall[] }
    | { role: 'tool'; tool_call_id: string; content: string };

export interface ToolSpec{
    type: 'function';
    function: { name: string; description: string; parameters: object };
}

export interface Spent{
    tokens: number;
    costUsd: number;
}

export interface Answer{
    text: string;
    calls: ToolCall[];
    usage: Spent;
}

export interface Grounded{
    url: string;
    title: string;
    snippets: string[];
}

export interface ConverseInput{
    model: string;
    messages: LoopMessage[];
    tools?: ToolSpec[];
    maxTokens: number;
    signal?: AbortSignal;
    onText?: (text: string) => void;
    quietMs?: number;
    pipelineId?: string;
}

export interface GatewayAccess{
    baseUrl: string;
    key: string;
    labId?: string;
    gatewayId?: string;
}

interface CallDelta{
    index: number;
    id?: string;
    function?: { name?: string; arguments?: string };
}

interface Usage{
    prompt_tokens: number;
    completion_tokens: number;
    cost?: number;
}

interface Chunk{
    choices: { delta: { content?: string | null; tool_calls?: CallDelta[] } }[];
    usage?: Usage | null;
}

interface Streamed{
    text: string;
    calls: ToolCall[];
    usage: Usage | null;
}

interface Grounding{
    grounding: { generic: Grounded[] };
}

type Amount = [UsageMetric, number];

export const CHAT_PATH = '/v1/chat/completions';
export const SEARCH_PATH = '/res/v1/llm/context';
const DATA = 'data: ';
const SECOND_MS = 1_000;
export const QUIET_MS = 300_000;
const DONE = `${DATA}[DONE]`;

const parseChunk = typia.json.createIsParse<Chunk>();
const parseGrounding = typia.json.createIsParse<Grounding>();

export class GatewayError extends Error{}

const wireOf = (message: LoopMessage): object => 'pictures' in message
    ? { role: message.role, content: [{ type: 'text', text: message.content }, ...message.pictures.map(({ mediaType, data }) => ({ type: 'image_url', image_url: { url: `data:${mediaType};base64,${data}` } }))] }
    : message;

export const unseen = (message: LoopMessage): LoopMessage => 'pictures' in message ? { role: message.role, content: `${message.content} [${message.pictures.length === 1 ? 'The image was' : 'The images were'} shown to you once and are no longer attached.]` } : message;

export const authHeaders = (key: string): Record<string, string> => ({ 'Authorization': `Bearer ${key}`, 'X-Subscription-Token': key });

const gather = (calls: ToolCall[], deltas: CallDelta[]): ToolCall[] => {
    const next = [...calls];
    for(const delta of deltas){
        const known = next[delta.index] ?? { id: '', type: 'function', function: { name: '', arguments: '' } };
        next[delta.index] = {
            id: delta.id ?? known.id,
            type: 'function',
            function: {
                name: known.function.name + (delta.function?.name ?? ''),
                arguments: known.function.arguments + (delta.function?.arguments ?? '')
            }
        };
    }

    return next;
};

const read = async (body: NonNullable<Response['body']>, onText?: (text: string) => void, onChunk?: () => void): Promise<Streamed> => {
    const reader = body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    let text = '';
    let calls: ToolCall[] = [];
    let usage: Usage | null = null;
    let next = await reader.read();
    while(!next.done){
        onChunk?.();
        buffer += next.value;
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for(const line of lines){
            if(!line.startsWith(DATA) || line.startsWith(DONE)) continue;
            const chunk = parseChunk(line.slice(DATA.length));
            if(chunk === null) continue;
            usage = chunk.usage ?? usage;
            const delta = chunk.choices[0]?.delta;
            if(delta === undefined) continue;
            if(delta.tool_calls !== undefined) calls = gather(calls, delta.tool_calls);
            const piece = delta.content ?? '';
            if(piece === '') continue;
            text += piece;
            onText?.(text);
        }
        next = await reader.read();
    }

    return { text, calls, usage };
};

export const accessOf = async (labId: string, gatewayId: string | null = null): Promise<GatewayAccess> => {
    const chosen = gatewayId === null ? null : await Gateway.findOneBy({ id: gatewayId, labId });
    const gateway = chosen ?? await Gateway.findOneBy({ labId, isDefault: true });
    if(gateway === null) return { ...serverAccess(), labId };

    return { baseUrl: gateway.baseUrl, key: keyOf(gateway), labId, gatewayId: gateway.id };
};

export class Llm{
    #access: GatewayAccess;

    constructor(access: GatewayAccess){
        this.#access = access;
    }

    async converse({ model, messages, tools = [], maxTokens, signal, onText, pipelineId, quietMs }: ConverseInput): Promise<Answer>{
        const quiet = new AbortController();
        let timer: NodeJS.Timeout | undefined;
        const heard = () => {
            clearTimeout(timer);
            if(quietMs !== undefined) timer = setTimeout(() => quiet.abort(), quietMs);
        };
        heard();
        try{
            const response = await fetch(`${this.#access.baseUrl}${CHAT_PATH}`, {
                method: 'POST',
                headers: { ...authHeaders(this.#access.key), 'Content-Type': 'application/json' },
                body: JSON.stringify({ model, messages: messages.map(wireOf), max_tokens: maxTokens, stream: true, stream_options: { include_usage: true }, ...(tools.length === 0 ? {} : { tools }) }),
                signal: signal === undefined ? quiet.signal : AbortSignal.any([signal, quiet.signal])
            });
            if(!response.ok || response.body === null) throw new GatewayError(`The gateway answered ${response.status}`);

            return await this.#answerOf(response.body, onText, heard, pipelineId);
        }catch(error: unknown){
            if(quiet.signal.aborted && quietMs !== undefined) throw new GatewayError(`The gateway sent nothing for ${Math.round(quietMs / SECOND_MS)} seconds`);
            throw error;
        }finally{
            clearTimeout(timer);
        }
    }

    async #answerOf(body: NonNullable<Response['body']>, onText: ((text: string) => void) | undefined, heard: () => void, pipelineId: string | undefined): Promise<Answer>{
        const { text, calls, usage } = await read(body, onText, heard);
        const tokens = usage === null ? 0 : usage.prompt_tokens + usage.completion_tokens;
        const costUsd = usage?.cost ?? 0;
        await this.#record(pipelineId, [['requests', 1], ['tokens', tokens], ['spend', costUsd]]);
        const made = calls.filter((call) => call.id !== '' && call.function.name !== '');
        if(text === '' && made.length === 0) throw new GatewayError('The gateway sent an empty answer');

        return { text, calls: made, usage: { tokens, costUsd } };
    }

    async search(query: string, signal?: AbortSignal, pipelineId?: string): Promise<Grounded[]>{
        const response = await fetch(`${this.#access.baseUrl}${SEARCH_PATH}?q=${encodeURIComponent(query)}`, { headers: authHeaders(this.#access.key), signal });
        if(!response.ok) return [];
        await this.#record(pipelineId, [['requests', 1]]);

        return parseGrounding(await response.text())?.grounding.generic ?? [];
    }

    async #record(pipelineId: string | undefined, amounts: Amount[]){
        const { labId, gatewayId } = this.#access;
        if(labId === undefined) return;
        await recordEntries(amounts.map(([metric, amount]) => ({ labId, metric, amount, pipelineId: pipelineId ?? null, gatewayId: gatewayId ?? null })));
    }
}

export const llmFor = async (labId: string, gatewayId: string | null = null): Promise<Llm> => new Llm(await accessOf(labId, gatewayId));
