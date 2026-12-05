import { isFleetEnabled } from '@/modules/fleet/services/enabled';
import { sweep } from '@/modules/fleet/services/sweep';
import BaseQueue from '@pollium/readable/queues/BaseQueue';

const SWEEP_MS = 60_000;

export default class FleetSweepQueue extends BaseQueue<Record<string, never>>{
    readonly name = 'fleet-sweep';
    protected readonly everyMs = isFleetEnabled() ? SWEEP_MS : undefined;
    protected readonly jobOptions = { attempts: 1, removeOnComplete: true, removeOnFail: true };

    async process(){
        await sweep();
    }
}
