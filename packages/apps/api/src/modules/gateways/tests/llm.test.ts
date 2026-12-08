import UsageEvent from '@/modules/analytics/models/UsageEvent';
import Gateway from '@/modules/gateways/models/Gateway';
import { cipher } from '@/modules/gateways/services/credentials';
import { CHAT_ENDPOINT } from '@/modules/gateways/services/gateways';
import { ChatMessage, Llm, accessOf, llmFor } from '@/modules/gateways/services/llm';
import { fakeGateway } from '@/modules/gateways/tests/fake-gateway';
import { useApp } from '@tests/app';
import { signIn } from '@tests/researchers';
import { afterEach, describe, expect, it, vi } from 'vitest';

const KEY = 'sk-lab-0123456789abcdefghijwxyz';
const PIPELINE_ID = '0190f4c2-7c1e-7000-8000-00000000a11c';
const QUESTION: ChatMessage[] = [{ role: 'user', content: 'What carries the heat?' }];
const ANSWER = { choices: [{ delta: { content: 'Phonons.' } }] };

const addGateway = (labId: string, encryptedKey: string | null, baseUrl = 'https://llm.lab.test', isDefault = true) => Gateway.create({
    labId,
    name: 'Lab gateway',
    baseUrl,
    encryptedKey,
    keyHint: '',
    isDefault,
    endpoints: [CHAT_ENDPOINT],
    models: ['gpt-5']
}).save();

const ledgerOf = async (labId: string) => (await UsageEvent.findBy({ labId })).map(({ metric, amount, pipelineId, gatewayId }) => ({ metric, amount, pipelineId, gatewayId }));

describe('llm', () => {
    const ctx = useApp();

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('reaches the server\'s gateway when the lab has none', async () => {
        const { labId } = await signIn(ctx.app, 'ada@lab.test');

        expect(await accessOf(labId)).toEqual({ baseUrl: 'http://gateway.test', key: 'test-key', labId });
    });

    it('reaches the lab\'s default gateway with its own key or the server\'s', async () => {
        const { labId } = await signIn(ctx.app, 'ada@lab.test');
        const other = await signIn(ctx.app, 'grace@lab.test');
        const own = await addGateway(labId, cipher().encrypt(KEY));
        const shared = await addGateway(other.labId, null);

        expect(await accessOf(labId)).toEqual({ baseUrl: 'https://llm.lab.test', key: KEY, labId, gatewayId: own.id });
        expect((await accessOf(other.labId)).key).toBe('test-key');
        expect((await accessOf(other.labId)).gatewayId).toBe(shared.id);
    });

    it('reaches the gateway a pipeline chose, and the default once that one is gone or not the lab\'s', async () => {
        const { labId } = await signIn(ctx.app, 'ada@lab.test');
        const other = await signIn(ctx.app, 'grace@lab.test');
        const fallback = await addGateway(labId, null);
        const chosen = await addGateway(labId, cipher().encrypt(KEY), 'https://second.lab.test', false);
        const theirs = await addGateway(other.labId, null, 'https://theirs.lab.test');

        expect(await accessOf(labId, chosen.id)).toEqual({ baseUrl: 'https://second.lab.test', key: KEY, labId, gatewayId: chosen.id });
        expect((await accessOf(labId, theirs.id)).gatewayId).toBe(fallback.id);
        const removedId = chosen.id;
        await chosen.remove();
        expect((await accessOf(labId, removedId)).gatewayId).toBe(fallback.id);
    });

    it('asks for usage and writes tokens, cost and the request to the ledger', async () => {
        const { labId } = await signIn(ctx.app, 'ada@lab.test');
        const gateway = await addGateway(labId, cipher().encrypt(KEY));
        const fake = fakeGateway({ key: KEY, models: [], canSearch: true, chunks: [ANSWER, { choices: [], usage: { prompt_tokens: 900, completion_tokens: 100, cost: 0.012 } }] });
        vi.stubGlobal('fetch', fake);
        const answer = await (await llmFor(labId)).converse({ model: 'gpt-5', messages: QUESTION, maxTokens: 100, pipelineId: PIPELINE_ID });
        const sent = JSON.parse(String(fake.mock.calls[0][1]?.body));

        expect(answer.text).toBe('Phonons.');
        expect(answer.usage).toEqual({ tokens: 1_000, costUsd: 0.012 });
        expect(sent.stream_options).toEqual({ include_usage: true });
        expect(await ledgerOf(labId)).toEqual(expect.arrayContaining([
            { metric: 'requests', amount: 1, pipelineId: PIPELINE_ID, gatewayId: gateway.id },
            { metric: 'tokens', amount: 1_000, pipelineId: PIPELINE_ID, gatewayId: gateway.id },
            { metric: 'spend', amount: 0.012, pipelineId: PIPELINE_ID, gatewayId: gateway.id }
        ]));
    });

    it('counts no cost when the gateway reports none', async () => {
        const { labId } = await signIn(ctx.app, 'ada@lab.test');
        vi.stubGlobal('fetch', fakeGateway({ key: 'test-key', models: [], canSearch: true, chunks: [{ ...ANSWER, usage: { prompt_tokens: 40, completion_tokens: 2 } }] }));
        await (await llmFor(labId)).converse({ model: 'gpt-5', messages: QUESTION, maxTokens: 100 });
        await (await llmFor(labId)).search('phonon transport', undefined, PIPELINE_ID);
        const ledger = await ledgerOf(labId);

        expect(ledger.filter((entry) => entry.metric === 'spend')).toEqual([]);
        expect(ledger).toEqual(expect.arrayContaining([
            { metric: 'tokens', amount: 42, pipelineId: null, gatewayId: null },
            { metric: 'requests', amount: 1, pipelineId: PIPELINE_ID, gatewayId: null }
        ]));
    });

    it('writes nothing for a client that names no lab', async () => {
        const { labId } = await signIn(ctx.app, 'ada@lab.test');
        vi.stubGlobal('fetch', fakeGateway({ key: 'test-key', models: [], canSearch: true, chunks: [ANSWER] }));
        await new Llm({ baseUrl: 'http://gateway.test', key: 'test-key' }).converse({ model: 'gpt-5', messages: QUESTION, maxTokens: 100 });

        expect(await UsageEvent.countBy({ labId })).toBe(0);
    });

    it('gives up on a gateway that goes quiet in the middle of an answer', async () => {
        vi.stubGlobal('fetch', vi.fn(async (_input: string | URL | Request, init?: RequestInit) => new Response(new ReadableStream({
            start(controller){
                controller.enqueue(new TextEncoder().encode(`data: ${JSON.stringify(ANSWER)}\n\n`));
                init?.signal?.addEventListener('abort', () => controller.error(new Error('aborted')));
            }
        }))));
        const call = new Llm({ baseUrl: 'http://gateway.test', key: 'test-key' }).converse({ model: 'gpt-5', messages: QUESTION, maxTokens: 100, quietMs: 50 });

        await expect(call).rejects.toThrow('The gateway sent nothing for 0 seconds');
    });
});
