import { runnerHub } from '@/modules/clusters/services/runner-hub';
import PendingRemoval from '@/modules/fleet/models/PendingRemoval';
import { workspacePathOf } from '@/modules/fleet/services/workspace';
import Workspace from '@/modules/workspaces/models/Workspace';

const send = async ({ id, clusterId, workspaceId, directory, image }: PendingRemoval) => {
    if(!runnerHub.isConnected(clusterId)) return;
    try{
        await runnerHub.call(clusterId, { type: 'workspace.remove', workspaceId, directory, image });
    }finally{
        await PendingRemoval.delete({ id });
    }
};

export const pendingOf = async ({ id, clusterId, path, image, pipelineId }: Workspace): Promise<PendingRemoval | null> => {
    if(path !== workspacePathOf(pipelineId)) return null;

    return PendingRemoval.create({ clusterId, workspaceId: id, directory: path, image }).save();
};

export const removeWorkspace = async (pipelineId: string) => {
    const workspace = await Workspace.findOneBy({ pipelineId });
    if(workspace === null) return;
    const pending = await pendingOf(workspace);
    await workspace.remove();
    if(pending !== null) await send(pending);
};

export const sendRemovals = async (clusterId: string) => {
    await Promise.all((await PendingRemoval.findBy({ clusterId })).map(send));
};
