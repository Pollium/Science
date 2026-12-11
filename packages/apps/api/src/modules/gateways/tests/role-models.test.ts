import Gateway from '@/modules/gateways/models/Gateway';
import { CHAT_ENDPOINT } from '@/modules/gateways/services/gateways';
import { modelFor } from '@/modules/gateways/services/role-models';
import { useApp } from '@tests/app';
import { signIn } from '@tests/researchers';
import { expectError, request, route } from '@pollium/readable/testing/request';
import { gatewayRoutes } from '@science/contracts/gateways/routes';
import { describe, expect, it } from 'vitest';

const POLLIUM_MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-sonnet-4-5'];

const addGateway = (labId: string, models: string[]) => Gateway.create({
    labId,
    name: 'Pollium Gateway',
    baseUrl: 'http://gateway.test',
    encryptedKey: null,
    keyHint: '',
    isDefault: true,
    endpoints: [CHAT_ENDPOINT],
    models
}).save();

describe('role models', () => {
    const ctx = useApp();

    it('gives every role a model before any is chosen', async () => {
        const { researcherId, labId } = await signIn(ctx.app, 'ada@lab.test');
        await addGateway(labId, POLLIUM_MODELS);
        const assigned = (await request(ctx.app, gatewayRoutes.roleModels, { as: researcherId })).data();

        expect(assigned).toHaveLength(13);
        expect(assigned.find((entry) => entry.role === 'writer')?.model).toBe('claude-opus-5-5');
        expect(assigned.find((entry) => entry.role === 'surveyor')?.model).toBe('claude-sonnet-5-5');
    });

    it('falls back to a model the lab\'s gateway serves', async () => {
        const { labId } = await signIn(ctx.app, 'ada@lab.test');
        await addGateway(labId, ['gpt-5', 'gpt-5-mini']);

        expect(await modelFor(labId, 'reviewer')).toBe('gpt-5');
    });

    it('assigns a model the lab\'s gateways serve', async () => {
        const { researcherId, labId } = await signIn(ctx.app, 'ada@lab.test');
        await addGateway(labId, POLLIUM_MODELS);
        const assigned = await request(ctx.app, gatewayRoutes.assignModel, { as: researcherId, body: { role: 'reviewer', model: 'claude-sonnet-4-5' } });
        const listed = (await request(ctx.app, gatewayRoutes.roleModels, { as: researcherId })).data();

        expect(assigned.data()).toEqual({ role: 'reviewer', model: 'claude-sonnet-4-5' });
        expect(listed.find((entry) => entry.role === 'reviewer')?.model).toBe('claude-sonnet-4-5');
        expect(await modelFor(labId, 'reviewer')).toBe('claude-sonnet-4-5');
    });

    it('refuses a model no gateway serves and a role that does not exist', async () => {
        const { researcherId, labId } = await signIn(ctx.app, 'ada@lab.test');
        await addGateway(labId, POLLIUM_MODELS);

        expectError(await request(ctx.app, gatewayRoutes.assignModel, { as: researcherId, body: { role: 'reviewer', model: 'gpt-5' } }), 422, 'Gateway::UnknownModel');
        expectError(await request(ctx.app, route('PUT', gatewayRoutes.assignModel.path), { as: researcherId, body: { role: 'oracle', model: 'claude-sonnet-4-5' } }), 400, 'Request::ValidationFailed');
    });

    it('keeps each lab\'s choices to itself', async () => {
        const { researcherId, labId } = await signIn(ctx.app, 'ada@lab.test');
        const other = await signIn(ctx.app, 'grace@lab.test');
        await addGateway(labId, POLLIUM_MODELS);
        await addGateway(other.labId, POLLIUM_MODELS);
        await request(ctx.app, gatewayRoutes.assignModel, { as: researcherId, body: { role: 'writer', model: 'claude-sonnet-4-5' } });

        expect(await modelFor(other.labId, 'writer')).toBe('claude-opus-5-5');
    });

    it('refuses a caller without a session', async () => {
        expectError(await request(ctx.app, gatewayRoutes.roleModels), 401, 'Auth::Unauthorized');
        expectError(await request(ctx.app, gatewayRoutes.assignModel, { body: { role: 'writer', model: 'claude-opus-5-5' } }), 401, 'Auth::Unauthorized');
    });
});
