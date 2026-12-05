import { parsed } from '@/shared/utils/json';
import typia from 'typia';

export interface ChatMessage{
    role: 'system' | 'user' | 'assistant';
    content: string;
}

export interface Grounded{
    url: string;
    title: string;
    snippets: string[];
}

interface Chunk{
    choices: { delta: { content?: string } }[];
}

interface Completion{
    choices: { message: { content: string } }[];
}

interface Grounding{
    grounding: { generic: Grounded[] };
}

const BASE = '/gateway';
const DATA = 'data: ';

const parseChunk = typia.json.createIsParse<Chunk>();
const parseCompletion = typia.json.createIsParse<Completion>();
const parseGrounding = typia.json.createIsParse<Grounding>();

export class GatewayError extends Error{}

const post = (body: object): Promise<Response> => fetch(`${BASE}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
});

export const complete = async (model: string, messages: ChatMessage[], maxTokens: number): Promise<string> => {
    const response = await post({ model, messages, max_tokens: maxTokens });
    if(!response.ok) throw new GatewayError(`The gateway answered ${response.status}`);

    return parsed(parseCompletion, await response.text())?.choices[0]?.message.content ?? '';
};

export const stream = async (model: string, messages: ChatMessage[], maxTokens: number, onText: (text: string) => void): Promise<string> => {
    const response = await post({ model, messages, max_tokens: maxTokens, stream: true });
    if(!response.ok || response.body === null) throw new GatewayError(`The gateway answered ${response.status}`);
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    let text = '';
    let next = await reader.read();
    while(!next.done){
        buffer += next.value;
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for(const line of lines){
            if(!line.startsWith(DATA)) continue;
            const delta = parsed(parseChunk, line.slice(DATA.length))?.choices[0]?.delta.content ?? '';
            if(delta === '') continue;
            text += delta;
            onText(text);
        }
        next = await reader.read();
    }
    if(text === '') throw new GatewayError('The gateway sent an empty answer');

    return text;
};

export const search = async (query: string): Promise<Grounded[]> => {
    const response = await fetch(`${BASE}/res/v1/llm/context?q=${encodeURIComponent(query)}`);
    if(!response.ok) return [];

    return parsed(parseGrounding, await response.text())?.grounding.generic ?? [];
};
