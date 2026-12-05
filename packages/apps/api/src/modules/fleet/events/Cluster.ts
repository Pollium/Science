import { ClusterEvent } from '@/modules/clusters/services/presence';
import { sendRemovals } from '@/modules/fleet/services/removals';
import { DefineEventGroup, Event } from '@pollium/readable/events/EventBus';

@DefineEventGroup('cluster')
export default class ClusterEvents{
    @Event('connected')
    async connected({ clusterId }: ClusterEvent){
        await sendRemovals(clusterId);
    }
}
