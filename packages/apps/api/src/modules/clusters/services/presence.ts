import Cluster from '@/modules/clusters/models/Cluster';
import { MachineFacts } from '@science/contracts/clusters/domain';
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

    async beat(credentialHash: string, load: number){
        await Cluster.update({ credentialHash }, { load: clampedLoad(load), lastSeenAt: new Date() });
    }

    async detach(clusterIds: string[]){
        if(clusterIds.length === 0) return;
        await Cluster.update({ id: In(clusterIds) }, { isConnected: false, load: 0 });
    }
}
