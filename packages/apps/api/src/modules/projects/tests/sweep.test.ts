import { Signed, aLab, aPipeline } from '@/modules/pipelines/tests/fixtures';
import ProjectFile from '@/modules/projects/models/ProjectFile';
import ProjectImport from '@/modules/projects/models/ProjectImport';
import ProjectService from '@/modules/projects/services/projects';
import { UNLAUNCHED_KEPT_MS, sweep } from '@/modules/projects/services/sweep';
import { REVTEX_MAIN, text, uploaded, zipOf } from '@/modules/projects/tests/archives';
import { useApp } from '@tests/app';
import { beforeEach, describe, expect, it } from 'vitest';

const MINUTE_MS = 60_000;

describe('sweeping imported projects', () => {
    const ctx = useApp();
    const projects = new ProjectService();
    let ada: Signed;

    const anUpload = async (name: string, ageMs: number): Promise<string> => {
        const archive = zipOf({ 'main.tex': text(REVTEX_MAIN), 'sections/results.tex': text('Rhenium moves with interstitials.') });
        const { id } = (await uploaded(ctx.app, ada.researcherId, archive, `${name}.zip`)).data();
        await ProjectImport.update({ id }, { createdAt: new Date(Date.now() - ageMs) });

        return id;
    };

    beforeEach(async () => {
        ada = await aLab('ada@lab.test');
    });

    it('deletes a project nobody launched within a day, with its files', async () => {
        const forgotten = await anUpload('forgotten', UNLAUNCHED_KEPT_MS + MINUTE_MS);
        await sweep();

        expect(await ProjectImport.existsBy({ id: forgotten })).toBe(false);
        expect(await ProjectFile.countBy({ importId: forgotten })).toBe(0);
    });

    it('keeps a project a pipeline launched and one uploaded within the day', async () => {
        const launched = await anUpload('launched', UNLAUNCHED_KEPT_MS + MINUTE_MS);
        const recent = await anUpload('recent', UNLAUNCHED_KEPT_MS - MINUTE_MS);
        expect(await projects.claim(launched, (await aPipeline(ada.labId)).id)).toBe(true);
        await sweep();

        expect((await ProjectImport.findBy({})).map((project) => project.id).sort()).toEqual([launched, recent].sort());
        expect(await ProjectFile.countBy({ importId: recent })).toBe(2);
    });
});
