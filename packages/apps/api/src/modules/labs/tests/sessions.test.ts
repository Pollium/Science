import { useApp } from '@tests/app';
import { expectError, request } from '@pollium/readable/testing/request';
import { labRoutes } from '@science/contracts/labs/routes';
import { templateRoutes } from '@science/contracts/templates/routes';
import { describe, expect, it } from 'vitest';

const RESEARCHER = { email: 'Ada@Lab.test', name: 'Ada' };

describe('sessions', () => {
    const ctx = useApp();

    it('signs a researcher in and opens their lab', async () => {
        const signed = await request(ctx.app, labRoutes.signIn, { body: RESEARCHER });
        expect(signed.status).toBe(201);
        const { token } = signed.data();
        const me = await request(ctx.app, labRoutes.me, { headers: { authorization: `Bearer ${token}` } });

        expect(me.data().researcher.email).toBe('ada@lab.test');
        expect(me.data().lab.name).toBe('Research lab');
    });

    it('keeps one lab across sign-ins', async () => {
        const first = (await request(ctx.app, labRoutes.signIn, { body: RESEARCHER })).data().token;
        const second = (await request(ctx.app, labRoutes.signIn, { body: RESEARCHER })).data().token;
        const labOf = async (token: string) => (await request(ctx.app, labRoutes.me, { headers: { authorization: `Bearer ${token}` } })).data().lab.id;

        expect(await labOf(first)).toBe(await labOf(second));
    });

    it('refuses a caller without a session', async () => {
        expectError(await request(ctx.app, templateRoutes.list), 401, 'Auth::Unauthorized');
    });
});
