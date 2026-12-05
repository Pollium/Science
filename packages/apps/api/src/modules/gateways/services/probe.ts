import { ServerAccess } from '@/modules/gateways/services/credentials';
import { CHAT_PATH, SEARCH_PATH, authHeaders } from '@/modules/gateways/services/llm';
import typia from 'typia';

export type ChatProbe = 'answered' | 'refused' | 'unreachable';

interface Reply{
    status: number;
    isJson: boolean;
    text: string;
}

interface ModelList{
    data: { id: string }[];
}

const MODELS_PATH = '/v1/models';
const PROBE_MS = 8_000;
const OK = 200;
const NOT_FOUND = 404;
const SERVER_ERROR = 500;
const REFUSED = new Set([401, 403]);

const parseModels = typia.json.createIsParse<ModelList>();

const reach = async (url: string, init: RequestInit): Promise<Reply | null> => {
    try{
        const response = await fetch(url, { ...init, signal: AbortSignal.timeout(PROBE_MS) });

        return { status: response.status, isJson: (response.headers.get('content-type') ?? '').includes('json'), text: await response.text() };
    }catch{
        return null;
    }
};

export const probeChat = async ({ baseUrl, key }: ServerAccess): Promise<ChatProbe> => {
    const reply = await reach(`${baseUrl}${CHAT_PATH}`, { method: 'POST', headers: { ...authHeaders(key), 'Content-Type': 'application/json' }, body: '{}' });
    if(reply === null || reply.status >= SERVER_ERROR) return 'unreachable';
    if(REFUSED.has(reply.status)) return 'refused';

    return reply.isJson ? 'answered' : 'unreachable';
};

export const probeSearch = async ({ baseUrl, key }: ServerAccess): Promise<boolean> => {
    const reply = await reach(`${baseUrl}${SEARCH_PATH}`, { headers: authHeaders(key) });

    return reply !== null && reply.status < SERVER_ERROR && reply.status !== NOT_FOUND && !REFUSED.has(reply.status);
};

export const listModels = async ({ baseUrl, key }: ServerAccess): Promise<string[]> => {
    const reply = await reach(`${baseUrl}${MODELS_PATH}`, { headers: authHeaders(key) });
    if(reply === null || reply.status !== OK) return [];

    return parseModels(reply.text)?.data.map((model) => model.id) ?? [];
};
