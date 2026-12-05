import { vi } from 'vitest';

export interface FakeGateway{
    key: string;
    models: string[];
    canSearch: boolean;
    chunks: object[];
}

const json = (status: number, body: object): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const stream = (chunks: object[]): Response => new Response(
    [...chunks.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`), 'data: [DONE]\n\n'].join(''),
    { headers: { 'content-type': 'text/event-stream' } }
);

const searched = { grounding: { generic: [{ url: 'https://arxiv.org/abs/2401.00001', title: 'Thermal transport in twisted bilayers', snippets: ['A phonon study.'] }] } };

export const fakeGateway = ({ key, models, canSearch, chunks }: FakeGateway) => vi.fn(async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const url = new URL(input instanceof Request ? input.url : input);
    if(new Headers(init?.headers).get('authorization') !== `Bearer ${key}`) return json(401, { error: 'ApiKey::Unauthorized' });
    if(url.pathname === '/v1/models') return json(200, { data: models.map((id) => ({ id })) });
    if(url.pathname === '/res/v1/llm/context' && !canSearch) return json(404, { message: 'Route not found' });
    if(url.pathname === '/res/v1/llm/context') return url.searchParams.has('q') ? json(200, searched) : json(422, { type: 'ErrorResponse' });
    if(url.pathname !== '/v1/chat/completions') return json(404, { message: 'Route not found' });

    return init?.body === '{}' ? json(404, { error: { code: 'model_not_found' } }) : stream(chunks);
});
