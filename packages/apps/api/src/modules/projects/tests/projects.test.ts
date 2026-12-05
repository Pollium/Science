import { Signed, aLab } from '@/modules/pipelines/tests/fixtures';
import ProjectFile from '@/modules/projects/models/ProjectFile';
import ProjectImport from '@/modules/projects/models/ProjectImport';
import { FIFO, REVTEX_MAIN, SYMLINK, special, text, uploaded, zipOf } from '@/modules/projects/tests/archives';
import { expectError } from '@pollium/readable/testing/request';
import { ARCHIVE_BYTES, FILE_BYTES, PROJECT_BYTES } from '@science/contracts/projects/limits';
import { useApp } from '@tests/app';
import { beforeEach, describe, expect, it } from 'vitest';

const FIGURE = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x00, 0xff, 0x10]);

describe('importing a LaTeX project', () => {
    const ctx = useApp();
    let ada: Signed;

    beforeEach(async () => {
        ada = await aLab('ada@lab.test');
    });

    it('takes a zip of the project, keeps its sources and figures, and leaves the build behind', async () => {
        const archive = zipOf({
            'main.tex': text(REVTEX_MAIN),
            'sections/results.tex': text('Rhenium moves with interstitials.'),
            'references.bib': text('@article{ma2021, title={Cascades}}'),
            'figures/fig3.pdf': FIGURE,
            'main.aux': text('\\relax'),
            'main.log': text('This is pdfTeX'),
            'main.pdf': text('%PDF-1.5 the compiled paper'),
            'build/main.pdf': text('%PDF-1.5 the compiled paper'),
            '.git/config': text('[core]'),
            'notes.docx': new Uint8Array([0x50, 0x4b, 0x03, 0x04]),
            'data/raw.tex': new Uint8Array([0x00, 0x01, 0x02])
        });
        const res = await uploaded(ctx.app, ada.researcherId, archive, 'wre-manuscript.zip');
        const figure = await ProjectFile.findOneByOrFail({ path: 'paper/figures/fig3.pdf' });

        expect(res.status).toBe(201);
        expect(res.data()).toEqual({
            id: expect.any(String),
            name: 'wre-manuscript',
            mainFile: 'main.tex',
            templateId: 'revtex',
            files: ['paper/figures/fig3.pdf', 'paper/main.tex', 'paper/references.bib', 'paper/sections/results.tex']
        });
        expect([...figure.bytes]).toEqual([...FIGURE]);
        expect(await ProjectImport.findOneByOrFail({ id: res.data().id })).toMatchObject({ labId: ada.labId, pipelineId: null });
    });

    it('takes a folder as the stepper packs it, and makes its main file paper/main.tex', async () => {
        const archive = zipOf({
            'neurips-draft/ms.tex': text('\\documentclass{article}\n% \\usepackage{icml2026}\n\\usepackage[preprint]{neurips_2025}\n\\begin{document}\n\\input{macros}\n\\end{document}\n'),
            'neurips-draft/macros.tex': text('\\newcommand{\\fcc}{fcc}'),
            'neurips-draft/ms.pdf': text('%PDF-1.5 the compiled paper'),
            'neurips-draft/figures/cascade.tex': text('\\documentclass{standalone}\n\\begin{document}A cascade.\\end{document}\n'),
            'neurips-draft/latexmkrc': text('$pdf_mode = 1;\n')
        });
        const res = await uploaded(ctx.app, ada.researcherId, archive, 'neurips-draft.zip');

        expect(res.status).toBe(201);
        expect(res.data()).toMatchObject({
            name: 'neurips-draft',
            mainFile: 'ms.tex',
            templateId: 'neurips',
            files: ['paper/figures/cascade.tex', 'paper/latexmkrc', 'paper/macros.tex', 'paper/main.tex']
        });
        expect(new TextDecoder().decode((await ProjectFile.findOneByOrFail({ path: 'paper/main.tex' })).bytes)).toContain('neurips_2025');
    });

    it('keeps a folder that sits beside the paper beside it in the workspace', async () => {
        const archive = zipOf({
            'revision/paper/main.tex': text(REVTEX_MAIN),
            'revision/paper/sections/results.tex': text('Rhenium moves with interstitials.'),
            'revision/figures/fig3.pdf': FIGURE,
            'revision/README.md': text('The manuscript and its figures.')
        });
        const res = await uploaded(ctx.app, ada.researcherId, archive, 'revision.zip');

        expect(res.data()).toMatchObject({ mainFile: 'paper/main.tex', templateId: 'revtex', files: ['README.md', 'figures/fig3.pdf', 'paper/main.tex', 'paper/sections/results.tex'] });
    });

    it('keeps the .bbl of a project that ships no .bib, as the bibliography of paper/main.tex', async () => {
        const bibliography = '\\begin{thebibliography}{1}\n\\bibitem{ma2021} Ma et al., Cascades.\n\\end{thebibliography}\n';
        const archive = zipOf({
            'ms.tex': text(REVTEX_MAIN),
            'ms.bbl': text(bibliography),
            'ms.blg': text('This is BibTeX'),
            'sections/results.tex': text('Rhenium moves with interstitials.')
        });
        const res = await uploaded(ctx.app, ada.researcherId, archive, 'arxiv-source.zip');

        expect(res.data()).toMatchObject({ mainFile: 'ms.tex', files: ['paper/main.bbl', 'paper/main.tex', 'paper/sections/results.tex'] });
        expect(new TextDecoder().decode((await ProjectFile.findOneByOrFail({ path: 'paper/main.bbl' })).bytes)).toBe(bibliography);
    });

    it('drops the .bbl when the project carries the .bib the paper names, and keeps it beside one it does not name', async () => {
        const built = '\\begin{thebibliography}{1}\n\\end{thebibliography}\n';
        const named = zipOf({ 'main.tex': text(REVTEX_MAIN), 'references.bib': text('@article{ma2021, title={Cascades}}'), 'main.bbl': text(built) });
        const unnamed = zipOf({ 'main.tex': text(REVTEX_MAIN), 'notes/reading.bib': text('@article{ma2021, title={Cascades}}'), 'main.bbl': text(built) });

        expect((await uploaded(ctx.app, ada.researcherId, named, 'named.zip')).data().files).toEqual(['paper/main.tex', 'paper/references.bib']);
        expect((await uploaded(ctx.app, ada.researcherId, unnamed, 'unnamed.zip')).data().files).toEqual(['paper/main.bbl', 'paper/main.tex', 'paper/notes/reading.bib']);
    });

    it('refuses a path that leaves the project and stores nothing', async () => {
        for(const path of ['../escape.tex', '/etc/cron.d/escape', 'paper\\..\\..\\escape.tex']){
            const archive = zipOf({ 'main.tex': text(REVTEX_MAIN), [path]: text('planted') });

            expectError(await uploaded(ctx.app, ada.researcherId, archive, 'escape.zip'), 400, `Project::PathOutside:${path.replaceAll('\\', '/')}`);
        }
        expect(await ProjectImport.count()).toBe(0);
    });

    it('refuses a symlink and anything else that is not a regular file', async () => {
        const linked = zipOf({ 'main.tex': text(REVTEX_MAIN), 'figures/fig3.pdf': special(SYMLINK, text('/etc/passwd')) });
        const piped = zipOf({ 'main.tex': text(REVTEX_MAIN), 'sections/results.tex': special(FIFO, new Uint8Array()) });

        expectError(await uploaded(ctx.app, ada.researcherId, linked, 'linked.zip'), 400, 'Project::NotRegular:figures/fig3.pdf');
        expectError(await uploaded(ctx.app, ada.researcherId, piped, 'piped.zip'), 400, 'Project::NotRegular:sections/results.tex');
    });

    it('refuses an archive, a file or a project over its limit', async () => {
        const project = Object.fromEntries(Array.from({ length: Math.ceil(PROJECT_BYTES / FILE_BYTES) + 1 }, (_, index) => [`figures/fig${index}.pdf`, new Uint8Array(FILE_BYTES)]));

        expectError(await uploaded(ctx.app, ada.researcherId, new Uint8Array(ARCHIVE_BYTES + 1), 'huge.zip'), 413, 'Request::FileTooLarge');
        expectError(await uploaded(ctx.app, ada.researcherId, zipOf({ 'main.tex': text(REVTEX_MAIN), 'figures/huge.pdf': new Uint8Array(FILE_BYTES + 1) }), 'figure.zip'), 413, 'Project::FileTooLarge:figures/huge.pdf');
        expectError(await uploaded(ctx.app, ada.researcherId, zipOf({ 'main.tex': text(REVTEX_MAIN), ...project }), 'project.zip'), 413, 'Project::TooLarge');
        expect(await ProjectImport.count()).toBe(0);
    });

    it('refuses what it cannot read as a LaTeX project', async () => {
        const sectionsOnly = zipOf({ 'sections/results.tex': text('Rhenium moves with interstitials.') });
        const twoMains = zipOf({ 'ms.tex': text(REVTEX_MAIN), 'main.tex': text('\\section{Results}') });

        expectError(await uploaded(ctx.app, ada.researcherId, text('not a zip at all'), 'paper.zip'), 400, 'Project::Unreadable');
        expectError(await uploaded(ctx.app, ada.researcherId, sectionsOnly, 'sections.zip'), 400, 'Project::NoMainFile');
        expectError(await uploaded(ctx.app, ada.researcherId, twoMains, 'two.zip'), 400, 'Project::MainTaken');
    });

    it('asks for a session', async () => {
        expectError(await uploaded(ctx.app, undefined, zipOf({ 'main.tex': text(REVTEX_MAIN) }), 'paper.zip'), 401, 'Auth::Unauthorized');
    });
});
