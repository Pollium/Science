import Gateway from '@/modules/gateways/models/Gateway';
import { cipher } from '@/modules/gateways/services/credentials';
import { llmFor } from '@/modules/gateways/services/llm';
import { fakeGateway } from '@/modules/gateways/tests/fake-gateway';
import { useApp } from '@tests/app';
import { signIn } from '@tests/researchers';
import { expectError, request } from '@pollium/readable/testing/request';
import { gatewayRoutes } from '@science/contracts/gateways/routes';
import { afterEach, describe, expect, it, vi } from 'vitest';

const KEY = 'sk-lab-0123456789abcdefghijwxyz';
const LAB_GATEWAY = { name: 'Lab gateway', baseUrl: 'https://llm.lab.test/', key: KEY };
const CHUNKS = [
    { choices: [{ delta: { content: 'Phonons ' } }] },
    { choices: [{ delta: { content: 'carry the heat.' } }] },
    { choices: [{ index: 0, delta: {}, finish_reason: 'stop' }], usage: { prompt_tokens: 1_200, completion_tokens: 80, total_tokens: 1_280, prompt_tokens_details: { cached_tokens: 0 }, cost: 0.0165 } }
];

const stubGateway = (canSearch = true) => {
    const fake = fakeGateway({ key: KEY, models: ['gpt-5', 'gpt-5-mini'], canSearch, chunks: CHUNKS });
    vi.stubGlobal('fetch', fake);

    return fake;
};

describe('gateways', () => {
    const ctx = useApp();

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('adds a gateway once it answers, and keeps its key out of every answer', async () => {
        stubGateway();
        const { researcherId, labId } = await signIn(ctx.app, 'ada@lab.test');
        const created = await request(ctx.app, gatewayRoutes.create, { as: researcherId, body: LAB_GATEWAY });
        const listed = await request(ctx.app, gatewayRoutes.list, { as: researcherId });
        const stored = await Gateway.findOneByOrFail({ labId });

        expect(created.status).toBe(201);
        expect(created.data()).toMatchObject({
            name: 'Lab gateway',
            baseUrl: 'https://llm.lab.test',
            keyHint: 'sk-lab-0…wxyz',
            isDefault: true,
            models: ['gpt-5', 'gpt-5-mini'],
            requestsToday: 0,
            costTodayUsd: 0
        });
        expect(created.data().endpoints.map((endpoint) => endpoint.capability)).toEqual(['chat', 'search']);
        expect(listed.data().map((gateway) => gateway.id)).toEqual([created.data().id]);
        expect(created.body.includes(KEY) || listed.body.includes(KEY)).toBe(false);
        expect(stored.encryptedKey === null ? '' : cipher().decrypt(stored.encryptedKey)).toBe(KEY);
        expect(stored.encryptedKey?.includes(KEY)).toBe(false);
    });

    it('keeps the first gateway as the default and leaves search out when it does not answer', async () => {
        const { researcherId } = await signIn(ctx.app, 'ada@lab.test');
        stubGateway();
        await request(ctx.app, gatewayRoutes.create, { as: researcherId, body: LAB_GATEWAY });
        stubGateway(false);
        const second = (await request(ctx.app, gatewayRoutes.create, { as: researcherId, body: { ...LAB_GATEWAY, name: 'Backup' } })).data();

        expect(second.isDefault).toBe(false);
        expect(second.endpoints.map((endpoint) => endpoint.capability)).toEqual(['chat']);
    });

    it('refuses a gateway that turns the key away, does not answer or has no address', async () => {
        const { researcherId, labId } = await signIn(ctx.app, 'ada@lab.test');
        stubGateway();
        expectError(await request(ctx.app, gatewayRoutes.create, { as: researcherId, body: { ...LAB_GATEWAY, key: 'sk-wrong-key-0123456789abcdef' } }), 422, 'Gateway::KeyRefused');
        expectError(await request(ctx.app, gatewayRoutes.create, { as: researcherId, body: { ...LAB_GATEWAY, baseUrl: 'ftp://llm.lab.test' } }), 400, 'Gateway::InvalidUrl');
        expectError(await request(ctx.app, gatewayRoutes.create, { as: researcherId, body: { ...LAB_GATEWAY, name: '  ' } }), 400, 'Gateway::Incomplete');
        vi.stubGlobal('fetch', vi.fn(async () => {
            throw new TypeError('fetch failed');
        }));
        expectError(await request(ctx.app, gatewayRoutes.create, { as: researcherId, body: LAB_GATEWAY }), 502, 'Gateway::Unreachable');

        expect(await Gateway.countBy({ labId })).toBe(0);
    });

    it('counts today\'s requests and cost from the ledger', async () => {
        stubGateway();
        const { researcherId, labId } = await signIn(ctx.app, 'ada@lab.test');
        await request(ctx.app, gatewayRoutes.create, { as: researcherId, body: LAB_GATEWAY });
        const llm = await llmFor(labId);
        await llm.converse({ model: 'gpt-5', messages: [{ role: 'user', content: 'What carries the heat?' }], maxTokens: 200 });
        await llm.search('phonon thermal conductivity');
        const [gateway] = (await request(ctx.app, gatewayRoutes.list, { as: researcherId })).data();

        expect(gateway.requestsToday).toBe(2);
        expect(gateway.costTodayUsd).toBeCloseTo(0.0165);
    });

    it('checks whether a gateway answers', async () => {
        stubGateway();
        const { researcherId } = await signIn(ctx.app, 'ada@lab.test');
        const { id } = (await request(ctx.app, gatewayRoutes.create, { as: researcherId, body: LAB_GATEWAY })).data();
        const reachable = (await request(ctx.app, gatewayRoutes.status, { as: researcherId, params: { id } })).data();
        vi.stubGlobal('fetch', vi.fn(async () => new Response('<html>down</html>', { status: 503 })));
        const down = (await request(ctx.app, gatewayRoutes.status, { as: researcherId, params: { id } })).data();

        expect(reachable).toEqual({ isReachable: true, canSearch: true });
        expect(down).toEqual({ isReachable: false, canSearch: false });
    });

    it('hides one lab\'s gateways from another', async () => {
        stubGateway();
        const { researcherId } = await signIn(ctx.app, 'ada@lab.test');
        const other = await signIn(ctx.app, 'grace@lab.test');
        const { id } = (await request(ctx.app, gatewayRoutes.create, { as: researcherId, body: LAB_GATEWAY })).data();

        expect((await request(ctx.app, gatewayRoutes.list, { as: other.researcherId })).data()).toEqual([]);
        expectError(await request(ctx.app, gatewayRoutes.status, { as: other.researcherId, params: { id } }), 404, 'Gateway::NotFound');
    });

    it('refuses a caller without a session', async () => {
        expectError(await request(ctx.app, gatewayRoutes.list), 401, 'Auth::Unauthorized');
        expectError(await request(ctx.app, gatewayRoutes.create, { body: LAB_GATEWAY }), 401, 'Auth::Unauthorized');
        expectError(await request(ctx.app, gatewayRoutes.status, { params: { id: '0190f4c2-7c1e-7000-8000-000000000000' } }), 401, 'Auth::Unauthorized');
    });
});
