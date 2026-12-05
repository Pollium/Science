import WebhookReceipt from '@/modules/iam/models/WebhookReceipt';
import { OMNI_KEY, bearer, nowSeconds, omniOrganization, omniToken, omniUser, useOmni } from '@/modules/iam/tests/omni';
import Lab from '@/modules/labs/models/Lab';
import Member from '@/modules/labs/models/Member';
import Researcher from '@/modules/labs/models/Researcher';
import { useApp } from '@tests/app';
import { jwtSecret } from '@pollium/readable/app/config';
import { sessionCutoffs } from '@pollium/readable/auth/sessions';
import { uuidv7 } from '@pollium/readable/database/models';
import { expectError, request, route } from '@pollium/readable/testing/request';
import { SIGNATURE_HEADER } from '@science/contracts/iam/domain';
import { iamRoutes } from '@science/contracts/iam/routes';
import { labRoutes } from '@science/contracts/labs/routes';
import { FastifyInstance } from 'fastify';
import { createHmac } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';

interface Signing{
    at: number;
    key: string;
}

interface Delivered{
    body: string;
    signature: string;
}

const WINDOW_SECONDS = 300;

const signed = (delivery: object, { at, key }: Signing = { at: nowSeconds(), key: OMNI_KEY }): Delivered => {
    const body = JSON.stringify(delivery);

    return { body, signature: `t=${at},v1=${createHmac('sha256', key).update(`${at}.${body}`).digest('hex')}` };
};

const post = (app: FastifyInstance, { body, signature }: Delivered) => request(app, route('POST', iamRoutes.webhook.path), {
    body,
    headers: { 'content-type': 'application/json', [SIGNATURE_HEADER]: signature }
});

const deliveryOf = (type: string, payload: object): object => ({ id: uuidv7(), type, payload, occurredAt: new Date().toISOString() });

describe('Omni webhooks', () => {
    const ctx = useApp();
    const omni = useOmni();

    const labOf = async (researcherId: string): Promise<string> => (await request(ctx.app, labRoutes.me, { as: researcherId })).data().lab.id;

    it('takes a delivery signed with the service key, of any type', async () => {
        const delivery = signed(deliveryOf('team.created', { teamId: uuidv7(), orgId: uuidv7(), createdBy: uuidv7() }));

        expect((await post(ctx.app, delivery)).status).toBe(204);
        expect(await WebhookReceipt.countBy({ type: 'team.created' })).toBe(1);
    });

    it('refuses a delivery signed with another key, tampered with or unsigned', async () => {
        const delivery = deliveryOf('user.removed', { userId: uuidv7() });
        const good = signed(delivery);

        expectError(await post(ctx.app, signed(delivery, { at: nowSeconds(), key: 'another-key' })), 401, 'Iam::InvalidSignature');
        expectError(await post(ctx.app, { ...good, body: good.body.replace('user.removed', 'team.removed') }), 401, 'Iam::InvalidSignature');
        expectError(await post(ctx.app, { ...good, signature: '' }), 401, 'Iam::InvalidSignature');
        expect(await WebhookReceipt.count()).toBe(0);
    });

    it('refuses every signature while the service key is unset', async () => {
        vi.stubEnv('OMNI_SERVICE_KEY', '');

        expectError(await post(ctx.app, signed(deliveryOf('user.removed', { userId: uuidv7() }), { at: nowSeconds(), key: '' })), 401, 'Iam::InvalidSignature');
    });

    it('refuses a signature from outside the five minute window', async () => {
        const delivery = deliveryOf('user.removed', { userId: uuidv7() });

        expectError(await post(ctx.app, signed(delivery, { at: nowSeconds() - WINDOW_SECONDS - 1, key: OMNI_KEY })), 401, 'Iam::InvalidSignature');
        expectError(await post(ctx.app, signed(delivery, { at: nowSeconds() + WINDOW_SECONDS + 1, key: OMNI_KEY })), 401, 'Iam::InvalidSignature');
        expect((await post(ctx.app, signed(delivery, { at: nowSeconds() - WINDOW_SECONDS + 1, key: OMNI_KEY }))).status).toBe(204);
    });

    it('acts on a delivery once, however often it arrives', async () => {
        const cut = vi.spyOn(sessionCutoffs, 'cut');
        const delivery = deliveryOf('session.revoked', { userId: uuidv7(), cutoff: nowSeconds() });
        const first = signed(delivery);

        expect((await post(ctx.app, first)).status).toBe(204);
        expect((await post(ctx.app, first)).status).toBe(204);
        expect((await post(ctx.app, signed(delivery))).status).toBe(204);
        expect(cut).toHaveBeenCalledTimes(1);
    });

    it('refuses a delivery of a known type whose payload is not that type\'s', async () => {
        expectError(await post(ctx.app, signed(deliveryOf('session.revoked', { userId: uuidv7() }))), 400, 'Iam::MalformedDelivery:session.revoked');
    });

    it('ends the sessions issued before session.revoked\'s cutoff', async () => {
        const ada = omniUser(omni, 'Ada');
        const now = nowSeconds();
        const older = omniToken(ada.id, jwtSecret(), now - 60);
        const newer = omniToken(ada.id, jwtSecret(), now);
        expect((await request(ctx.app, labRoutes.me, { headers: bearer(older) })).status).toBe(200);
        await post(ctx.app, signed(deliveryOf('session.revoked', { userId: ada.id, cutoff: now - 30 })));

        expectError(await request(ctx.app, labRoutes.me, { headers: bearer(older) }), 401, 'Auth::InvalidToken');
        expect((await request(ctx.app, labRoutes.me, { headers: bearer(newer) })).status).toBe(200);
    });

    it('moves a researcher to the lab of the organization they switch to', async () => {
        const ada = omniUser(omni, 'Ada');
        const hopper = omniOrganization(omni, 'Hopper lab', [{ userId: ada.id, role: 'admin' }]);
        expect(await labOf(ada.id)).toBe(ada.id);
        ada.activeOrgId = hopper.id;
        expect(await labOf(ada.id)).toBe(ada.id);
        await post(ctx.app, signed(deliveryOf('user.activeOrg.changed', { userId: ada.id, orgId: hopper.id })));

        expect(await labOf(ada.id)).toBe(hopper.id);
    });

    it('removes a researcher Omni removed with the labs only they belonged to', async () => {
        const ada = omniUser(omni, 'Ada');
        const grace = omniUser(omni, 'Grace');
        const hopper = omniOrganization(omni, 'Hopper lab', [{ userId: ada.id, role: 'admin' }, { userId: grace.id, role: 'member' }]);
        await labOf(ada.id);
        ada.activeOrgId = hopper.id;
        grace.activeOrgId = hopper.id;
        await post(ctx.app, signed(deliveryOf('user.activeOrg.changed', { userId: ada.id, orgId: hopper.id })));
        await labOf(ada.id);
        await labOf(grace.id);
        omni.users.delete(ada.id);
        expect((await post(ctx.app, signed(deliveryOf('user.removed', { userId: ada.id })))).status).toBe(204);

        expect(await Researcher.findOneBy({ id: ada.id })).toBeNull();
        expect(await Member.findBy({ researcherId: ada.id })).toEqual([]);
        expect(await Lab.findOneBy({ id: ada.id })).toBeNull();
        expect((await Member.findBy({ labId: hopper.id })).map((seat) => seat.researcherId)).toEqual([grace.id]);
        expect(await labOf(grace.id)).toBe(hopper.id);
        expectError(await request(ctx.app, labRoutes.me, { as: ada.id }), 401, 'Auth::Unauthorized');
    });
});
