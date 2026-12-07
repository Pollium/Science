import { isFleetEnabled } from '@/modules/fleet/services/enabled';
import { move } from '@/modules/fleet/services/moves';
import BaseQueue from '@pollium/readable/queues/BaseQueue';

export interface MoveJob{
    pipelineId: string;
}

const FAILED_KEPT = 200;

export default class FleetMoveQueue extends BaseQueue<MoveJob>{
    readonly name = 'fleet-move';
    protected readonly jobOptions = { attempts: 1, removeOnComplete: true, removeOnFail: FAILED_KEPT };

    async process({ pipelineId }: MoveJob){
        if(!isFleetEnabled()) return;
        await move(pipelineId);
    }
}
