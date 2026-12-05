import { isFleetEnabled } from '@/modules/fleet/services/enabled';
import { provision } from '@/modules/fleet/services/provision';
import BaseQueue from '@pollium/readable/queues/BaseQueue';

export interface StartJob{
    pipelineId: string;
}

const FAILED_KEPT = 200;

export default class FleetStartQueue extends BaseQueue<StartJob>{
    readonly name = 'fleet-start';
    protected readonly jobOptions = { attempts: 1, removeOnComplete: true, removeOnFail: FAILED_KEPT };

    async process({ pipelineId }: StartJob){
        if(!isFleetEnabled()) return;
        await provision(pipelineId);
    }
}
