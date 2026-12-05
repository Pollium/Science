import { ArchivedFile } from '@/modules/projects/services/archive';
import { classOf, sourceOf, templateIdOf } from '@/modules/projects/services/latex';
import { ProjectErrors } from '@science/contracts/projects/errors';
import { extensionOf } from '@science/contracts/workspaces/files';

export interface ProjectLayout{
    mainFile: string;
    templateId: string | null;
    files: ArchivedFile[];
}

const PAPER = 'paper';
const MAIN = 'main.tex';
const MAIN_PATH = `${PAPER}/${MAIN}`;
const TEX = '.tex';
const PDF = '.pdf';
const STANDALONE = 'standalone';

const topOf = (path: string): string => path.split('/')[0];

const folderOf = (path: string): string => path.slice(0, Math.max(0, path.lastIndexOf('/')));

const nameOf = (path: string): string => path.slice(path.lastIndexOf('/') + 1);

const depthOf = (path: string): number => path.split('/').length;

const strippedOf = (files: ArchivedFile[]): ArchivedFile[] => {
    const tops = new Set(files.map(({ path }) => topOf(path)));
    const [top] = tops;
    if(tops.size !== 1 || files.some(({ path }) => path === top)) return files;

    return strippedOf(files.map((file) => ({ ...file, path: file.path.slice(top.length + 1) })));
};

const isMain = ({ path, bytes }: ArchivedFile): boolean => {
    if(extensionOf(path) !== TEX) return false;
    const documentClass = classOf(sourceOf(bytes));

    return documentClass !== null && documentClass !== STANDALONE;
};

const byPlace = (left: ArchivedFile, right: ArchivedFile): number => {
    const depth = depthOf(left.path) - depthOf(right.path);
    if(depth !== 0) return depth;
    const named = Number(nameOf(right.path) === MAIN) - Number(nameOf(left.path) === MAIN);

    return named === 0 ? left.path.localeCompare(right.path) : named;
};

const besideOf = (path: string, parent: string): string | null => {
    if(parent === '') return path;

    return path.startsWith(`${parent}/`) ? path.slice(parent.length + 1) : null;
};

const placedOf = (path: string, folder: string): string | null => {
    if(folder === '') return `${PAPER}/${path}`;
    if(path.startsWith(`${folder}/`)) return `${PAPER}/${path.slice(folder.length + 1)}`;
    const beside = besideOf(path, folderOf(folder));

    return beside === null || topOf(beside) === PAPER ? null : beside;
};

const builtOf = (mainPath: string): string => `${mainPath.slice(0, -TEX.length)}${PDF}`;

export const layoutOf = (archived: ArchivedFile[]): ProjectLayout => {
    const files = strippedOf(archived);
    const main = files.filter(isMain).sort(byPlace).at(0);
    if(main === undefined) throw ProjectErrors.NoMainFile();
    const folder = folderOf(main.path);
    const built = builtOf(main.path);
    const placed = files.filter((file) => file !== main && file.path !== built).flatMap((file) => {
        const path = placedOf(file.path, folder);

        return path === null ? [] : [{ path, bytes: file.bytes }];
    });
    if(placed.some((file) => file.path === MAIN_PATH)) throw ProjectErrors.MainTaken();
    const unique = new Map([{ path: MAIN_PATH, bytes: main.bytes }, ...placed].map((file) => [file.path, file]));

    return { mainFile: main.path, templateId: templateIdOf(sourceOf(main.bytes)), files: [...unique.values()] };
};
