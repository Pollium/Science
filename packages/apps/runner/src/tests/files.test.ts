import { WorkspaceFiles } from '@/files';
import { Ledger } from '@/ledger';
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const WORKSPACE_ID = 'machines-files';

describe('workspace files', () => {
    let root = '';
    let ledger = '';
    let directory = '';
    let files = new WorkspaceFiles(tmpdir(), new Ledger(tmpdir()));

    beforeEach(async () => {
        root = await mkdtemp(join(tmpdir(), 'science-machines-'));
        ledger = await mkdtemp(join(tmpdir(), 'science-ledger-'));
        directory = join(root, 'ptm-thermal');
        await mkdir(join(directory, 'paper/sections'), { recursive: true });
        await mkdir(join(directory, 'paper/build'), { recursive: true });
        await mkdir(join(directory, '.git'), { recursive: true });
        await writeFile(join(directory, 'paper/main.tex'), '\\input{sections/intro}');
        await writeFile(join(directory, 'paper/sections/intro.tex'), 'Intro.');
        await writeFile(join(directory, 'paper/fig1.pdf'), '%PDF-1.5 figure');
        await writeFile(join(directory, 'paper/build/main.pdf'), '%PDF-1.5 paper');
        await writeFile(join(directory, '.git/config'), '[core]');
        await writeFile(join(root, 'secret.txt'), 'outside');
        files = new WorkspaceFiles(root, new Ledger(ledger));
    });

    afterEach(async () => {
        await rm(root, { recursive: true, force: true });
        await rm(ledger, { recursive: true, force: true });
    });

    const target = (path: string) => ({ workspaceId: WORKSPACE_ID, directory, path });

    it('lists the files a researcher edits, without hidden folders or the build', async () => {
        const listed = await files.list({ workspaceId: WORKSPACE_ID, directory });

        expect(listed).toEqual([
            { path: 'paper/fig1.pdf', size: 15, isText: false },
            { path: 'paper/main.tex', size: 22, isText: true },
            { path: 'paper/sections/intro.tex', size: 6, isText: true }
        ]);
    });

    it('lists one folder at a time, folders first, without hidden folders or the build', async () => {
        const top = await files.dir({ workspaceId: WORKSPACE_ID, directory, folder: '' });
        const paper = await files.dir({ workspaceId: WORKSPACE_ID, directory, folder: 'paper/' });

        expect(top).toEqual([{ path: 'paper', size: 0, isText: false, isFolder: true }]);
        expect(paper).toEqual([
            { path: 'paper/sections', size: 0, isText: false, isFolder: true },
            { path: 'paper/fig1.pdf', size: 15, isText: false, isFolder: false },
            { path: 'paper/main.tex', size: 22, isText: true, isFolder: false }
        ]);
        await expect(files.dir({ workspaceId: WORKSPACE_ID, directory, folder: '..' })).rejects.toMatchObject({ message: 'Runner::OutsideWorkspace' });
        await expect(files.dir({ workspaceId: WORKSPACE_ID, directory, folder: 'paper/build' })).rejects.toMatchObject({ message: 'Runner::OutsideWorkspace' });
    });

    it('reads a file with its media type', async () => {
        const figure = await files.read(target('paper/fig1.pdf'));
        const source = await files.read(target('paper/main.tex'));

        expect(figure.mediaType).toBe('application/pdf');
        expect(source.mediaType).toBe('text/plain; charset=utf-8');
        expect(new TextDecoder().decode(source.bytes)).toBe('\\input{sections/intro}');
    });

    it('refuses paths that leave the workspace, hidden files and the build', async () => {
        for(const path of ['../secret.txt', '/etc/passwd', '.git/config', 'paper/build/main.pdf']){
            await expect(files.read(target(path))).rejects.toMatchObject({ message: 'Runner::OutsideWorkspace' });
        }
    });

    it('refuses a symlink that points out of the workspace', async () => {
        await symlink(join(root, 'secret.txt'), join(directory, 'paper/escape.tex'));

        await expect(files.read(target('paper/escape.tex'))).rejects.toMatchObject({ message: 'Runner::OutsideWorkspace' });
        await expect(files.write({ ...target('paper/escape.tex'), bytes: new TextEncoder().encode('x') })).rejects.toMatchObject({ message: 'Runner::OutsideWorkspace' });
        expect(await readFile(join(root, 'secret.txt'), 'utf8')).toBe('outside');
    });

    it('refuses a workspace directory outside the runner\'s root', async () => {
        await expect(files.list({ workspaceId: WORKSPACE_ID, directory: tmpdir() })).rejects.toMatchObject({ message: 'Runner::OutsideRoot' });
        await expect(files.list({ workspaceId: WORKSPACE_ID, directory: root })).rejects.toMatchObject({ message: 'Runner::OutsideRoot' });
    });

    it('writes text files and the figures LaTeX includes, and nothing else', async () => {
        const written = await files.write({ ...target('paper/sections/intro.tex'), bytes: new TextEncoder().encode('A new intro.') });
        const figure = await files.write({ ...target('paper/figures/Cascade.PNG'), bytes: new Uint8Array([137, 80, 78, 71]) });

        expect(written).toEqual({ path: 'paper/sections/intro.tex', size: 12, isText: true });
        expect(figure).toEqual({ path: 'paper/figures/Cascade.PNG', size: 4, isText: false });
        expect(await readFile(join(directory, 'paper/sections/intro.tex'), 'utf8')).toBe('A new intro.');
        expect([...await readFile(join(directory, 'paper/figures/Cascade.PNG'))]).toEqual([137, 80, 78, 71]);
        await expect(files.write({ ...target('paper/project.zip'), bytes: new Uint8Array() })).rejects.toMatchObject({ message: 'Runner::NotText' });
    });

    it('creates a new text file and the folders it needs inside the workspace', async () => {
        await files.write({ ...target('figures/scripts/fig2.py'), bytes: new TextEncoder().encode('import figkit') });
        await files.write({ ...target('craft/science.mplstyle'), bytes: new TextEncoder().encode('font.size: 7') });

        expect(await readFile(join(directory, 'figures/scripts/fig2.py'), 'utf8')).toBe('import figkit');
        expect(await readFile(join(directory, 'craft/science.mplstyle'), 'utf8')).toBe('font.size: 7');
    });

    it('refuses to create a file in a hidden folder, the build or a folder that links out of the workspace', async () => {
        await symlink(root, join(directory, 'outside'));

        for(const path of ['outside/planted.tex', '.git/hooks/planted.py', 'paper/build/planted.tex', '../planted.tex']){
            await expect(files.write({ ...target(path), bytes: new TextEncoder().encode('x') })).rejects.toMatchObject({ message: 'Runner::OutsideWorkspace' });
        }
        await expect(readFile(join(root, 'planted.tex'), 'utf8')).rejects.toMatchObject({ code: 'ENOENT' });
    });

    it('serves the compiled paper from the build', async () => {
        const pdf = await files.pdf({ workspaceId: WORKSPACE_ID, directory });

        expect(new TextDecoder().decode(pdf.bytes)).toBe('%PDF-1.5 paper');
    });

    it('reads a workspace directory given relative to the root', async () => {
        const listed = await files.list({ workspaceId: WORKSPACE_ID, directory: 'ptm-thermal' });
        const made = await files.prepare({ workspaceId: WORKSPACE_ID, directory: 'pipelines/gb-diffusion' });

        expect(listed.map((file) => file.path)).toContain('paper/main.tex');
        expect(made.endsWith(join('pipelines', 'gb-diffusion'))).toBe(true);
        await expect(files.prepare({ workspaceId: WORKSPACE_ID, directory: '../elsewhere' })).rejects.toMatchObject({ message: 'Runner::OutsideRoot' });
    });

    it('creates a new workspace directory only inside the root', async () => {
        const made = await files.prepare({ workspaceId: WORKSPACE_ID, directory: join(root, 'gb-diffusion') });

        expect(made.endsWith('gb-diffusion')).toBe(true);
        await expect(files.prepare({ workspaceId: WORKSPACE_ID, directory: join(tmpdir(), 'science-machines-elsewhere') })).rejects.toMatchObject({ message: 'Runner::OutsideRoot' });
    });
});
