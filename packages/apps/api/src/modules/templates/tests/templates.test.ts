import { useApp } from '@tests/app';
import { signIn } from '@tests/researchers';
import { expectError, request } from '@pollium/readable/testing/request';
import { templateRoutes } from '@science/contracts/templates/routes';
import { describe, expect, it } from 'vitest';

describe('templates', () => {
    const ctx = useApp();

    it('lists the catalogue with arXiv as the default of a new lab', async () => {
        const { researcherId } = await signIn(ctx.app, 'ada@lab.test');
        const templates = (await request(ctx.app, templateRoutes.list, { as: researcherId })).data();

        expect(templates).toHaveLength(7);
        expect(templates.filter((template) => template.isDefault).map((template) => template.id)).toEqual(['arxiv']);
    });

    it('makes another template the lab\'s default', async () => {
        const { researcherId } = await signIn(ctx.app, 'ada@lab.test');
        const chosen = await request(ctx.app, templateRoutes.makeDefault, { as: researcherId, params: { id: 'revtex' } });
        const templates = (await request(ctx.app, templateRoutes.list, { as: researcherId })).data();
        const read = (await request(ctx.app, templateRoutes.read, { as: researcherId, params: { id: 'revtex' } })).data();

        expect(chosen.data()).toMatchObject({ id: 'revtex', isDefault: true });
        expect(templates.filter((template) => template.isDefault).map((template) => template.id)).toEqual(['revtex']);
        expect(read.isDefault).toBe(true);
    });

    it('keeps each lab\'s default to itself', async () => {
        const { researcherId } = await signIn(ctx.app, 'ada@lab.test');
        const other = await signIn(ctx.app, 'grace@lab.test');
        await request(ctx.app, templateRoutes.makeDefault, { as: researcherId, params: { id: 'neurips' } });
        const theirs = (await request(ctx.app, templateRoutes.read, { as: other.researcherId, params: { id: 'neurips' } })).data();

        expect(theirs.isDefault).toBe(false);
    });

    it('answers 404 for a template outside the catalogue', async () => {
        const { researcherId } = await signIn(ctx.app, 'ada@lab.test');

        expectError(await request(ctx.app, templateRoutes.read, { as: researcherId, params: { id: 'acm' } }), 404, 'Template::NotFound');
        expectError(await request(ctx.app, templateRoutes.makeDefault, { as: researcherId, params: { id: 'acm' } }), 404, 'Template::NotFound');
    });

    it('refuses a caller without a session', async () => {
        expectError(await request(ctx.app, templateRoutes.read, { params: { id: 'arxiv' } }), 401, 'Auth::Unauthorized');
        expectError(await request(ctx.app, templateRoutes.makeDefault, { params: { id: 'arxiv' } }), 401, 'Auth::Unauthorized');
    });
});
