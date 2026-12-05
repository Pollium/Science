import { gatesOf } from '@/modules/labs/services/settings';
import { useApp } from '@tests/app';
import { signIn } from '@tests/researchers';
import { expectError, request, route } from '@pollium/readable/testing/request';
import { labRoutes } from '@science/contracts/labs/routes';
import { describe, expect, it } from 'vitest';

describe('settings', () => {
    const ctx = useApp();

    it('opens a lab with every gate on', async () => {
        const { researcherId } = await signIn(ctx.app, 'ada@lab.test');
        const settings = (await request(ctx.app, labRoutes.settings, { as: researcherId })).data();

        expect(settings).toEqual({ name: 'Research lab', members: 1, blocksProse: true, blocksFigures: true, signsBundle: true });
    });

    it('keeps a gate turned off and leaves the others as they were', async () => {
        const { researcherId, labId } = await signIn(ctx.app, 'ada@lab.test');
        const updated = (await request(ctx.app, labRoutes.updateSettings, { as: researcherId, body: { blocksFigures: false } })).data();
        await request(ctx.app, labRoutes.updateSettings, { as: researcherId, body: { signsBundle: false } });
        const read = (await request(ctx.app, labRoutes.settings, { as: researcherId })).data();

        expect(updated.blocksFigures).toBe(false);
        expect(read).toMatchObject({ blocksProse: true, blocksFigures: false, signsBundle: false });
        expect(await gatesOf(labId)).toEqual({ blocksProse: true, blocksFigures: false, signsBundle: false });
    });

    it('keeps each lab\'s gates to itself', async () => {
        const { researcherId } = await signIn(ctx.app, 'ada@lab.test');
        const other = await signIn(ctx.app, 'grace@lab.test');
        await request(ctx.app, labRoutes.updateSettings, { as: researcherId, body: { blocksProse: false } });

        expect((await request(ctx.app, labRoutes.settings, { as: other.researcherId })).data().blocksProse).toBe(true);
    });

    it('refuses a gate that is not a switch', async () => {
        const { researcherId } = await signIn(ctx.app, 'ada@lab.test');

        expectError(await request(ctx.app, route('PATCH', labRoutes.updateSettings.path), { as: researcherId, body: { blocksProse: 'yes' } }), 400, 'Request::ValidationFailed');
    });

    it('refuses a caller without a session', async () => {
        expectError(await request(ctx.app, labRoutes.settings), 401, 'Auth::Unauthorized');
        expectError(await request(ctx.app, labRoutes.updateSettings, { body: { blocksProse: false } }), 401, 'Auth::Unauthorized');
    });
});
