import { isFleetEnabled } from '@/modules/fleet/services/enabled';
import { stepAgent } from '@/modules/fleet/services/step';
import BaseQueue from '@pollium/readable/queues/BaseQueue';

export interface StepJob{
    agentId: string;
}

const STEPS_AT_ONCE = 16;
const ATTEMPTS = 3;
const RETRY_MS = 5_000;
const FAILED_KEPT = 200;

export default class AgentStepQueue extends BaseQueue<StepJob>{
    readonly name = 'fleet-step';
    protected readonly concurrency = STEPS_AT_ONCE;
    protected readonly jobOptions = { attempts: ATTEMPTS, backoff: { type: 'exponential', delay: RETRY_MS }, removeOnComplete: true, removeOnFail: FAILED_KEPT };

    async process({ agentId }: StepJob){
        if(!isFleetEnabled()) return;
        await stepAgent(agentId);
    }
}
