import LeadService from '@/modules/chats/services/lead';
import BaseQueue from '@pollium/readable/queues/BaseQueue';

export interface LeadJob{
    chatId: string;
    turnId: string;
}

const TURNS_AT_ONCE = 16;
const ATTEMPTS = 3;
const BACKOFF_MS = 1_000;

export default class LeadQueue extends BaseQueue<LeadJob>{
    readonly name = 'chat-lead';
    protected readonly concurrency = TURNS_AT_ONCE;
    protected readonly jobOptions = { attempts: ATTEMPTS, backoff: { type: 'exponential', delay: BACKOFF_MS }, removeOnComplete: true };

    process({ chatId, turnId }: LeadJob){
        return new LeadService().reply(chatId, turnId);
    }
}
