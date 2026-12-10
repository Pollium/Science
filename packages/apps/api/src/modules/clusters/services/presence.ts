import Cluster from '@/modules/clusters/models/Cluster';
import Workspace from '@/modules/workspaces/models/Workspace';
import { MachineFacts } from '@science/contracts/clusters/domain';
import { RunnerHeartbeat } from '@science/contracts/runner/domain';
import { In } from 'typeorm';

export interface ClusterEvent{
    clusterId: string;
}

declare global{
    interface EventMap{
        'cluster.connected': ClusterEvent;
    }
}

const clampedLoad = (load: number): number => Math.min(1, Math.max(0, load));

export default class PresenceService{
    async attach(credentialHash: string): Promise<string[]>{
        const clusters = await Cluster.findBy({ credentialHash });
        await Cluster.update({ credentialHash }, { isConnected: true, lastSeenAt: new Date() });

        return clusters.map((cluster) => cluster.id);
    }

    async describe(credentialHash: string, facts: MachineFacts){
        const { host, os, osVersion, cores, memoryGb, diskGb, gpus, runtime } = facts;
        await Cluster.update({ credentialHash }, { host, os, osVersion, cores, memoryGb, diskGb, gpus, runtime, lastSeenAt: new Date() });
    }

    async beat(credentialHash: string, beat: RunnerHeartbeat){
        const { load, memoryUsedGb = null, swapGb = null, swapUsedGb = null, diskUsedGb = null, workspaces = [] } = beat;
        await Cluster.update({ credentialHash }, { load: clampedLoad(load), memoryUsedGb, swapGb, swapUsedGb, diskUsedGb, lastSeenAt: new Date() });
        const clusterIds = (await Cluster.findBy({ credentialHash })).map((cluster) => cluster.id);
        if(clusterIds.length === 0) return;
        const used = new Map(workspaces.map((usage) => [usage.workspaceId, usage.memoryGb]));
        const hosted = await Workspace.findBy({ clusterId: In(clusterIds) });
        const changed = hosted.filter((workspace) => workspace.memoryUsedGb !== (used.get(workspace.id) ?? null));
        for(const workspace of changed) await Workspace.update({ id: workspace.id }, { memoryUsedGb: used.get(workspace.id) ?? null });
    }

    async detach(clusterIds: string[]){
        if(clusterIds.length === 0) return;
        await Cluster.update({ id: In(clusterIds) }, { isConnected: false, load: 0, memoryUsedGb: null, swapGb: null, swapUsedGb: null, diskUsedGb: null });
    }
}
