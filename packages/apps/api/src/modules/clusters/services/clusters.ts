import Cluster from '@/modules/clusters/models/Cluster';
import { runnerHub } from '@/modules/clusters/services/runner-hub';
import Workspace from '@/modules/workspaces/models/Workspace';
import { findOrThrow } from '@pollium/readable/database/queries';
import { ClusterStatus, Cluster as ClusterView } from '@science/contracts/clusters/domain';
import { ClusterErrors } from '@science/contracts/clusters/errors';

const BUSY_LOAD = 0.8;
const STALE_MS = 45_000;

export const statusOf = (cluster: Cluster, now: number): ClusterStatus => {
    if(!cluster.isConnected || now - cluster.lastSeenAt.getTime() > STALE_MS) return 'offline';

    return cluster.load >= BUSY_LOAD ? 'busy' : 'online';
};

const viewOf = (cluster: Cluster, workspaces: Workspace[], now: number): ClusterView => ({
    id: cluster.id,
    name: cluster.name,
    host: cluster.host,
    os: cluster.os,
    osVersion: cluster.osVersion,
    status: statusOf(cluster, now),
    cores: cluster.cores,
    memoryGb: cluster.memoryGb,
    diskGb: cluster.diskGb,
    gpus: cluster.gpus,
    runtime: cluster.runtime,
    load: cluster.load,
    workspaceIds: workspaces.filter((workspace) => workspace.clusterId === cluster.id).map((workspace) => workspace.id),
    connectedAt: cluster.connectedAt.toISOString(),
    lastSeenAt: cluster.lastSeenAt.toISOString()
});

export default class ClusterService{
    async list(labId: string): Promise<ClusterView[]>{
        const clusters = await Cluster.find({ where: { labId }, order: { createdAt: 'ASC', id: 'ASC' } });
        const workspaces = await Workspace.find({ where: { labId }, order: { createdAt: 'ASC' } });
        const now = Date.now();

        return clusters.map((cluster) => viewOf(cluster, workspaces, now));
    }

    async read(labId: string, id: string): Promise<ClusterView>{
        const cluster = await findOrThrow(Cluster, { id, labId }, ClusterErrors.NotFound);
        const workspaces = await Workspace.find({ where: { clusterId: id }, order: { createdAt: 'ASC' } });

        return viewOf(cluster, workspaces, Date.now());
    }

    async remove(labId: string, id: string): Promise<void>{
        const cluster = await findOrThrow(Cluster, { id, labId }, ClusterErrors.NotFound);
        if(await Workspace.existsBy({ clusterId: id })) throw ClusterErrors.InUse();
        await cluster.remove();
        runnerHub.release(id);
    }
}
