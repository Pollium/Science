import { Containers } from '@/containers';
import { WorkspaceFiles } from '@/files';
import { RemovedWorkspace, WorkspaceRemoval } from '@science/contracts/runner/domain';

export const removeWorkspace = async (removal: WorkspaceRemoval, files: WorkspaceFiles, containers: Containers): Promise<RemovedWorkspace> => {
    const folder = await files.madeFolderOf(removal);
    const name = await containers.remove(removal);
    if(folder === null) return { name, directory: null };
    await files.erase(removal, folder, (made) => containers.empty(made, removal.image));

    return { name, directory: folder };
};
