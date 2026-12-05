import { ProjectErrors } from '@science/contracts/projects/errors';
import { FILE_BYTES, MAX_ENTRIES, PROJECT_BYTES } from '@science/contracts/projects/limits';
import { isListed, kindOf } from '@science/contracts/workspaces/files';
import { buffer } from 'node:stream/consumers';
import { Entry, ZipFile, fromBufferPromise, getFileNameLowLevel } from 'yauzl';

export interface ArchivedFile{
    path: string;
    bytes: Buffer;
}

interface KeptEntry{
    entry: Entry;
    path: string;
}

const ABSOLUTE = /^(?:\/|[a-zA-Z]:)/;
const PARENT = '..';
const CURRENT = '.';
const FOLDER_END = '/';
const MODE_SHIFT = 16;
const FILE_TYPE = 0o170000;
const REGULAR = 0o100000;
const NUL = 0;

const pathOf = (name: string): string => {
    const segments = name.split('/');
    if(ABSOLUTE.test(name) || segments.includes(PARENT)) throw ProjectErrors.PathOutside(name);

    return segments.filter((segment) => segment !== '' && segment !== CURRENT).join('/');
};

const isRegular = (entry: Entry): boolean => {
    const type = (entry.externalFileAttributes >>> MODE_SHIFT) & FILE_TYPE;

    return type === 0 || type === REGULAR;
};

const keptOf = (entry: Entry): KeptEntry | null => {
    const name = getFileNameLowLevel(entry.generalPurposeBitFlag, entry.fileNameRaw, entry.extraFields, false);
    const path = pathOf(name);
    if(path === '' || name.endsWith(FOLDER_END) || !path.split('/').every(isListed)) return null;
    if(!isRegular(entry)) throw ProjectErrors.NotRegular(path);
    if(kindOf(path) === null) return null;
    if(entry.uncompressedSize > FILE_BYTES) throw ProjectErrors.FileTooLarge(path);

    return { entry, path };
};

const opened = async (archive: Buffer): Promise<ZipFile> => {
    try{
        return await fromBufferPromise(archive, { lazyEntries: true, decodeStrings: false, validateEntrySizes: true });
    }catch{
        throw ProjectErrors.Unreadable();
    }
};

const entriesOf = async (zip: ZipFile): Promise<Entry[]> => {
    if(zip.entryCount > MAX_ENTRIES) throw ProjectErrors.TooManyFiles();
    const entries: Entry[] = [];
    try{
        for await(const entry of zip.eachEntry()) entries.push(entry);
    }catch{
        throw ProjectErrors.Unreadable();
    }

    return entries;
};

const bytesOf = async (zip: ZipFile, { entry, path }: KeptEntry): Promise<Buffer> => {
    if(!entry.canDecodeFileData()) throw ProjectErrors.Unreadable(path);
    try{
        return await buffer(await zip.openReadStreamPromise(entry));
    }catch{
        throw ProjectErrors.Unreadable(path);
    }
};

const isBinaryText = ({ path, bytes }: ArchivedFile): boolean => kindOf(path) === 'text' && bytes.includes(NUL);

export const archivedOf = async (archive: Buffer): Promise<ArchivedFile[]> => {
    const zip = await opened(archive);
    const kept = (await entriesOf(zip)).map(keptOf).filter((entry) => entry !== null);
    if(kept.reduce((total, { entry }) => total + entry.uncompressedSize, 0) > PROJECT_BYTES) throw ProjectErrors.TooLarge();
    const files: ArchivedFile[] = [];
    for(const entry of kept) files.push({ path: entry.path, bytes: await bytesOf(zip, entry) });

    return files.filter((file) => !isBinaryText(file));
};
