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

export type LoopMessage =
    | ChatMessage
    | { role: 'assistant'; content: string; tool_calls: ToolCall[] }
    | { role: 'tool'; tool_call_id: string; content: string };

export interface ToolSpec{
    type: 'function';
    function: { name: string; description: string; parameters: object };
}

export interface Answer{
    text: string;
    calls: ToolCall[];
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
}

export interface GatewayAccess{
    baseUrl: string;
    key: string;
}

interface CallDelta{
    index: number;
    id?: string;
    function?: { name?: string; arguments?: string };
}

interface Chunk{
    choices: { delta: { content?: string | null; tool_calls?: CallDelta[] } }[];
}

interface Grounding{
    grounding: { generic: Grounded[] };
}

const DEFAULT_URL = 'https://gateway.pollium.io';
const DATA = 'data: ';

const parseChunk = typia.json.createIsParse<Chunk>();
const parseGrounding = typia.json.createIsParse<Grounding>();

export class GatewayError extends Error{}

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

export const accessOf = async (labId: string): Promise<GatewayAccess> => {
    void labId;

    return { baseUrl: process.env.GATEWAY_URL ?? DEFAULT_URL, key: process.env.GATEWAY_KEY ?? '' };
};

export class Llm{
    #access: GatewayAccess;

    constructor(access: GatewayAccess){
        this.#access = access;
    }

    async converse({ model, messages, tools = [], maxTokens, signal, onText }: ConverseInput): Promise<Answer>{
        const response = await fetch(`${this.#access.baseUrl}/v1/chat/completions`, {
            method: 'POST',
            headers: { ...this.#headers(), 'Content-Type': 'application/json' },
            body: JSON.stringify({ model, messages, max_tokens: maxTokens, stream: true, ...(tools.length === 0 ? {} : { tools }) }),
            signal
        });
        if(!response.ok || response.body === null) throw new GatewayError(`The gateway answered ${response.status}`);
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = '';
        let text = '';
        let calls: ToolCall[] = [];
        let next = await reader.read();
        while(!next.done){
            buffer += next.value;
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';
            for(const line of lines){
                if(!line.startsWith(DATA)) continue;
                const delta = parseChunk(line.slice(DATA.length))?.choices[0]?.delta;
                if(delta === undefined) continue;
                if(delta.tool_calls !== undefined) calls = gather(calls, delta.tool_calls);
                const piece = delta.content ?? '';
                if(piece === '') continue;
                text += piece;
                onText?.(text);
            }
            next = await reader.read();
        }
        const made = calls.filter((call) => call.id !== '' && call.function.name !== '');
        if(text === '' && made.length === 0) throw new GatewayError('The gateway sent an empty answer');

        return { text, calls: made };
    }

    async search(query: string, signal?: AbortSignal): Promise<Grounded[]>{
        const response = await fetch(`${this.#access.baseUrl}/res/v1/llm/context?q=${encodeURIComponent(query)}`, { headers: this.#headers(), signal });
        if(!response.ok) return [];

        return parseGrounding(await response.text())?.grounding.generic ?? [];
    }

    #headers(): Record<string, string>{
        return { 'Authorization': `Bearer ${this.#access.key}`, 'X-Subscription-Token': this.#access.key };
    }
}

export const llmFor = async (labId: string): Promise<Llm> => new Llm(await accessOf(labId));
