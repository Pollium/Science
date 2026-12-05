import { PickedFile } from '@/modules/pipelines/utils/project-archive';

const LEADING_SLASH = /^\//;

const isFile = (entry: FileSystemEntry): entry is FileSystemFileEntry => entry.isFile;

const isFolder = (entry: FileSystemEntry): entry is FileSystemDirectoryEntry => entry.isDirectory;

const fileOf = (entry: FileSystemFileEntry): Promise<File> => new Promise((resolve, reject) => entry.file(resolve, reject));

const batchOf = (reader: FileSystemDirectoryReader): Promise<FileSystemEntry[]> => new Promise((resolve, reject) => reader.readEntries(resolve, reject));

const childrenOf = async (reader: FileSystemDirectoryReader): Promise<FileSystemEntry[]> => {
    const batch = await batchOf(reader);

    return batch.length === 0 ? [] : [...batch, ...await childrenOf(reader)];
};

const filesUnder = async (entry: FileSystemEntry): Promise<PickedFile[]> => {
    if(isFile(entry)) return [{ path: entry.fullPath.replace(LEADING_SLASH, ''), file: await fileOf(entry) }];
    if(!isFolder(entry)) return [];
    const children = await childrenOf(entry.createReader());

    return (await Promise.all(children.map(filesUnder))).flat();
};

export const droppedOf = async (items: DataTransferItemList): Promise<PickedFile[]> => {
    const entries = [...items].map((item) => item.webkitGetAsEntry()).filter((entry) => entry !== null);

    return (await Promise.all(entries.map(filesUnder))).flat();
};
