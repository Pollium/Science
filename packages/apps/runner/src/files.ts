import { Ledger } from '@/ledger';
import { isMissing } from '@/missing';
import { FileContent, FileTarget, FileWrite, FolderTarget, WorkspaceTarget } from '@science/contracts/runner/domain';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { WorkspaceEntry, WorkspaceFile } from '@science/contracts/workspaces/domain';
import { isListed, kindOf } from '@science/contracts/workspaces/files';
import { lstat, mkdir, readFile, readdir, realpath, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';

const MEDIA: Record<string, string> = { '.pdf': 'application/pdf', '.png': 'image/png', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.eps': 'application/postscript' };
const TEXT_MEDIA = 'text/plain; charset=utf-8';
const PAPER_PDF = 'paper/build/main.pdf';

const DENIED = new Set(['EACCES', 'EPERM']);

const isInside = (base: string, target: string): boolean => target.startsWith(base + sep);

const isDenied = (error: unknown): boolean => error instanceof Error && 'code' in error && typeof error.code === 'string' && DENIED.has(error.code);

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

        return [{ path, size, isText: kindOf(entry.name) === 'text' }];
    }));

    return files.flat().sort((left, right) => left.path.localeCompare(right.path));
};

const byKindThenName = (left: WorkspaceEntry, right: WorkspaceEntry): number => Number(right.isFolder) - Number(left.isFolder) || left.path.localeCompare(right.path);

const entriesOf = async (base: string, folder: string, real: string): Promise<WorkspaceEntry[]> => {
    const entries = await readdir(real, { withFileTypes: true });
    const listed = await Promise.all(entries.filter((entry) => isListed(entry.name)).map(async (entry): Promise<WorkspaceEntry> => {
        const path = folder === '' ? entry.name : `${folder}/${entry.name}`;
        if(entry.isDirectory()) return { path, size: 0, isText: false, isFolder: true };
        const { size } = await stat(join(base, path));

        return { path, size, isText: kindOf(entry.name) === 'text', isFolder: false };
    }));

    return listed.sort(byKindThenName);
};

export class WorkspaceFiles{
    #root: string;
    #ledger: Ledger;

    constructor(root: string, ledger: Ledger){
        this.#root = resolve(root);
        this.#ledger = ledger;
    }

    async directoryOf({ directory }: WorkspaceTarget): Promise<string>{
        const root = await realpath(this.#root);
        const real = await realOf(resolve(this.#root, directory));
        if(!isInside(root, real)) throw RunnerErrors.OutsideRoot();

        return real;
    }

    async prepare(target: WorkspaceTarget): Promise<string>{
        const made = await mkdir(await this.#withinRoot(target), { recursive: true });
        const directory = await this.directoryOf(target);
        if(made !== undefined) await this.#ledger.record(target.workspaceId, directory);

        return directory;
    }

    async madeFolderOf(target: WorkspaceTarget): Promise<string | null>{
        const asked = await this.#withinRoot(target);
        if(await existingOf(asked) !== asked) return null;
        const directory = await this.directoryOf(target);
        if(await this.#ledger.folderOf(target.workspaceId) !== directory) throw RunnerErrors.ForeignFolder();

        return directory;
    }

    async erase(target: WorkspaceTarget, folder: string, empty: (folder: string) => Promise<void>){
        try{
            await rm(folder, { recursive: true, force: true });
        }catch(error: unknown){
            if(!isDenied(error)) throw error;
            await empty(folder);
            await rm(folder, { recursive: true, force: true });
        }
        await this.#ledger.forget(target.workspaceId);
    }

    async list(target: WorkspaceTarget): Promise<WorkspaceFile[]>{
        return walk(await this.directoryOf(target), '');
    }

    async dir(target: FolderTarget): Promise<WorkspaceEntry[]>{
        const base = await this.directoryOf(target);
        const folder = target.folder.replace(/^\/+|\/+$/g, '');
        if(folder === '') return entriesOf(base, '', base);
        const real = await realOf(askedOf(base, folder));
        if(!isInside(base, real)) throw RunnerErrors.OutsideWorkspace();

        return entriesOf(base, folder, real);
    }

    async read(target: FileTarget): Promise<FileContent>{
        const file = await this.#fileOf(target);

        return { mediaType: MEDIA[extname(file).toLowerCase()] ?? TEXT_MEDIA, bytes: await readFile(file) };
    }

    async write(target: FileWrite): Promise<WorkspaceFile>{
        const kind = kindOf(target.path);
        if(kind === null) throw RunnerErrors.NotText();
        const file = await this.#writableOf(target);
        await writeFile(file, target.bytes);

        return { path: target.path, size: target.bytes.length, isText: kind === 'text' };
    }

    async pdf(target: WorkspaceTarget): Promise<FileContent>{
        const base = await this.directoryOf(target);
        const file = await realOf(join(base, PAPER_PDF));
        if(!isInside(base, file)) throw RunnerErrors.OutsideWorkspace();

        return { mediaType: MEDIA['.pdf'], bytes: await readFile(file) };
    }

    async #withinRoot({ directory }: WorkspaceTarget): Promise<string>{
        const asked = resolve(this.#root, directory);
        if(!isInside(this.#root, asked) && !isInside(await realpath(this.#root), asked)) throw RunnerErrors.OutsideRoot();

        return asked;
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
