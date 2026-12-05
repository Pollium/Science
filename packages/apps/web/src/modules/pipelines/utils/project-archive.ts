import { isListed, kindOf } from '@science/contracts/workspaces/files';
import { Zippable, zipSync } from 'fflate';

export interface PickedFile{
    path: string;
    file: File;
}

const ZIP = '.zip';
const ZIP_TYPE = 'application/zip';
const STORED = 0;

export const isArchive = (files: PickedFile[]): boolean => files.length === 1 && files[0].path.toLowerCase().endsWith(ZIP);

export const isProjectFile = ({ path }: PickedFile): boolean => path.split('/').every(isListed) && kindOf(path) !== null;

const entryOf = async ({ path, file }: PickedFile): Promise<[string, Uint8Array]> => [path, new Uint8Array(await file.arrayBuffer())];

export const archiveOf = async (name: string, files: PickedFile[]): Promise<File> => {
    if(isArchive(files)) return files[0].file;
    const entries: Zippable = Object.fromEntries(await Promise.all(files.filter(isProjectFile).map(entryOf)));

    return new File([zipSync(entries, { level: STORED }).slice()], `${name}${ZIP}`, { type: ZIP_TYPE });
};
