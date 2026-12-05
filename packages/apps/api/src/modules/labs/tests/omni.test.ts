import { bearer, omniOrganization, omniToken, omniUser, useOmni } from '@/modules/iam/tests/omni';
import Member from '@/modules/labs/models/Member';
import Researcher from '@/modules/labs/models/Researcher';
import { sampleId } from '@/modules/sample/services/sample-id';
import { useApp } from '@tests/app';
import { jwtSecret } from '@pollium/readable/app/config';
import { uuidv7 } from '@pollium/readable/database/models';
import { expectError, request } from '@pollium/readable/testing/request';
import { labRoutes } from '@science/contracts/labs/routes';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { describe, expect, it, vi } from 'vitest';

const OTHER_SECRET = 'not-omnis-secret';

describe('signing in through Omni', () => {
    const ctx = useApp();
    const omni = useOmni();

    it('provisions a researcher from Omni\'s directory on their first call', async () => {
        const ada = omniUser(omni, 'Ada');
        const me = await request(ctx.app, labRoutes.me, { headers: bearer(omniToken(ada.id, jwtSecret())) });

        expect(me.data()).toEqual({ researcher: { id: ada.id, name: 'Ada', email: 'ada@lab.test' }, lab: { id: ada.id, name: 'Research lab' } });
        expect(omni.asked).toEqual([`/directory/users/${ada.id}`]);
        expect(await Member.findBy({ researcherId: ada.id })).toMatchObject([{ labId: ada.id, role: 'owner' }]);
    });

    it('accepts a token signed with the secret Omni shares and refuses one signed with another', async () => {
        const ada = omniUser(omni, 'Ada');
        const grace = omniUser(omni, 'Grace');

        expect((await request(ctx.app, labRoutes.me, { headers: bearer(omniToken(ada.id, jwtSecret())) })).status).toBe(200);
        expectError(await request(ctx.app, labRoutes.me, { headers: bearer(omniToken(grace.id, OTHER_SECRET)) }), 401, 'Auth::InvalidToken');
        expect(omni.asked).not.toContain(`/directory/users/${grace.id}`);
        expect(await Researcher.findOneBy({ id: grace.id })).toBeNull();
    });

    it('refuses a session whose account Omni no longer has', async () => {
        expectError(await request(ctx.app, labRoutes.me, { as: uuidv7() }), 401, 'Auth::Unauthorized');
    });

    it('lets in only the holders of OMNI_ROLE when it is set', async () => {
        vi.stubEnv('OMNI_ROLE', 'science');
        const ada = omniUser(omni, 'Ada', ['science']);
        const grace = omniUser(omni, 'Grace', ['foundry']);

        expect((await request(ctx.app, labRoutes.me, { as: ada.id })).status).toBe(200);
        expectError(await request(ctx.app, labRoutes.me, { as: grace.id }), 403, 'Iam::MissingRole');
        expectError(await request(ctx.app, pipelineRoutes.list, { as: grace.id }), 403, 'Iam::MissingRole');
        expect(await Researcher.findOneBy({ id: grace.id })).toBeNull();
    });

    it('seats the researchers of one organization in its lab, with their roles', async () => {
        const ada = omniUser(omni, 'Ada');
        const grace = omniUser(omni, 'Grace');
        const hopper = omniOrganization(omni, 'Hopper lab', [{ userId: ada.id, role: 'admin' }, { userId: grace.id, role: 'member' }]);
        ada.activeOrgId = hopper.id;
        grace.activeOrgId = hopper.id;
        const adaLab = (await request(ctx.app, labRoutes.me, { as: ada.id })).data().lab;
        const graceLab = (await request(ctx.app, labRoutes.me, { as: grace.id })).data().lab;
        const seats = await Member.findBy({ labId: hopper.id });

        expect(adaLab).toEqual({ id: hopper.id, name: 'Hopper lab' });
        expect(graceLab).toEqual(adaLab);
        expect(Object.fromEntries(seats.map((seat) => [seat.researcherId, seat.role]))).toEqual({ [ada.id]: 'owner', [grace.id]: 'researcher' });
        expect((await request(ctx.app, labRoutes.settings, { as: grace.id })).data().members).toBe(2);
    });

    it('keeps someone whose organization is the default one in a lab of their own', async () => {
        const ada = omniUser(omni, 'Ada');
        ada.activeOrgId = omniOrganization(omni, 'Pollium', [{ userId: ada.id, role: 'member' }], true).id;

        expect((await request(ctx.app, labRoutes.me, { as: ada.id })).data().lab).toEqual({ id: ada.id, name: 'Research lab' });
    });

    it('opens a new lab with the sample when SCIENCE_SAMPLE is on', async () => {
        vi.stubEnv('SCIENCE_SAMPLE', 'true');
        const ada = omniUser(omni, 'Ada');
        const pipelines = (await request(ctx.app, pipelineRoutes.list, { as: ada.id })).data();

        expect(pipelines).toHaveLength(5);
        expect(pipelines.map((pipeline) => pipeline.id)).toContain(sampleId(ada.id, 'pipeline:ptm-thermal'));
    });

    it('closes the dev sign-in', async () => {
        expectError(await request(ctx.app, labRoutes.signIn, { body: { email: 'ada@lab.test', name: 'Ada' } }), 403, 'Lab::SignInClosed');
    });
});
