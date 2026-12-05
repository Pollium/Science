import { WorkspaceFile } from '@science/contracts/workspaces/domain';

export interface Folder{
    name: string;
    path: string;
    folders: Folder[];
    files: WorkspaceFile[];
}

const folderIn = (parent: Folder, name: string): Folder => {
    const found = parent.folders.find((folder) => folder.name === name);
    if(found !== undefined) return found;
    const created = { name, path: parent.path === '' ? name : `${parent.path}/${name}`, folders: [], files: [] };
    parent.folders.push(created);

    return created;
};

export const treeOf = (files: WorkspaceFile[]): Folder => {
    const root: Folder = { name: '', path: '', folders: [], files: [] };
    for(const file of files){
        const parts = file.path.split('/');
        const parent = parts.slice(0, -1).reduce(folderIn, root);
        parent.files.push(file);
    }

    return root;
};

export const nameOf = (path: string): string => path.split('/').at(-1) ?? path;

export const foldersOf = (path: string): string[] => path.split('/').slice(0, -1).map((_, index, parts) => parts.slice(0, index + 1).join('/'));
