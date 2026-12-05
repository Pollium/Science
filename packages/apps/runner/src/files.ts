import { isMissing } from '@/missing';
import { FileContent, FileTarget, FileWrite, WorkspaceTarget } from '@science/contracts/runner/domain';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { WorkspaceFile } from '@science/contracts/workspaces/domain';
import { lstat, mkdir, readFile, readdir, realpath, stat, writeFile } from 'node:fs/promises';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';

const TEXT = new Set(['.tex', '.bib', '.cls', '.sty', '.bst', '.py', '.md', '.csv', '.json', '.txt', '.mplstyle', '']);
const SKIPPED = new Set(['build', 'node_modules', '__pycache__']);
const MEDIA: Record<string, string> = { '.pdf': 'application/pdf', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg' };
const TEXT_MEDIA = 'text/plain; charset=utf-8';
const PAPER_PDF = 'paper/build/main.pdf';

const isInside = (base: string, target: string): boolean => target.startsWith(base + sep);

const isListed = (name: string): boolean => !name.startsWith('.') && !SKIPPED.has(name);

const realOf = async (path: string): Promise<string> => {
    try{
        return await realpath(path);
    }catch(error: unknown){
        if(isMissing(error)) throw RunnerErrors.FileMissing();
        throw error;
    }
};

const existingOf = async (path: string): Promise<string> => {
    try{
        await lstat(path);

        return path;
    }catch(error: unknown){
        if(!isMissing(error)) throw error;

        return existingOf(dirname(path));
    }
};

const askedOf = (base: string, path: string): string => {
    const asked = resolve(base, path);
    if(!isInside(base, asked) || !relative(base, asked).split(sep).every(isListed)) throw RunnerErrors.OutsideWorkspace();

    return asked;
};

const walk = async (base: string, folder: string): Promise<WorkspaceFile[]> => {
    const entries = await readdir(join(base, folder), { withFileTypes: true });
    const files = await Promise.all(entries.filter((entry) => isListed(entry.name)).map(async (entry) => {
        const path = folder === '' ? entry.name : `${folder}/${entry.name}`;
        if(entry.isDirectory()) return walk(base, path);
        const { size } = await stat(join(base, path));

        return [{ path, size, isText: TEXT.has(extname(entry.name)) }];
    }));

    return files.flat().sort((left, right) => left.path.localeCompare(right.path));
};

export class WorkspaceFiles{
    #root: string;

    constructor(root: string){
        this.#root = resolve(root);
    }

    async directoryOf({ directory }: WorkspaceTarget): Promise<string>{
        const root = await realpath(this.#root);
        const real = await realOf(resolve(this.#root, directory));
        if(!isInside(root, real)) throw RunnerErrors.OutsideRoot();

        return real;
    }

    async prepare(target: WorkspaceTarget): Promise<string>{
        const asked = resolve(this.#root, target.directory);
        if(!isInside(this.#root, asked) && !isInside(await realpath(this.#root), asked)) throw RunnerErrors.OutsideRoot();
        await mkdir(asked, { recursive: true });

        return this.directoryOf(target);
    }

    async list(target: WorkspaceTarget): Promise<WorkspaceFile[]>{
        return walk(await this.directoryOf(target), '');
    }

    async read(target: FileTarget): Promise<FileContent>{
        const file = await this.#fileOf(target);

        return { mediaType: MEDIA[extname(file)] ?? TEXT_MEDIA, bytes: await readFile(file) };
    }

    async write(target: FileWrite): Promise<WorkspaceFile>{
        if(!TEXT.has(extname(target.path))) throw RunnerErrors.NotText();
        const file = await this.#writableOf(target);
        await writeFile(file, target.bytes);

        return { path: target.path, size: target.bytes.length, isText: true };
    }

    async pdf(target: WorkspaceTarget): Promise<FileContent>{
        const base = await this.directoryOf(target);
        const file = await realOf(join(base, PAPER_PDF));
        if(!isInside(base, file)) throw RunnerErrors.OutsideWorkspace();

        return { mediaType: MEDIA['.pdf'], bytes: await readFile(file) };
    }

    async #fileOf(target: FileTarget): Promise<string>{
        const base = await this.directoryOf(target);
        const real = await realOf(askedOf(base, target.path));
        if(!isInside(base, real)) throw RunnerErrors.OutsideWorkspace();

        return real;
    }

    async #writableOf(target: FileTarget): Promise<string>{
        const base = await this.directoryOf(target);
        const asked = askedOf(base, target.path);
        const found = await existingOf(asked);
        const real = await realOf(found);
        const isFolderOfBase = found !== asked && real === base;
        if(!isFolderOfBase && !isInside(base, real)) throw RunnerErrors.OutsideWorkspace();
        await mkdir(dirname(asked), { recursive: true });

        return asked;
    }
}
