import { sweep } from '@/modules/projects/services/sweep';
import BaseQueue from '@pollium/readable/queues/BaseQueue';

const SWEEP_MS = 60 * 60 * 1000;

export default class ProjectSweepQueue extends BaseQueue<Record<string, never>>{
    readonly name = 'project-sweep';
    protected readonly everyMs = SWEEP_MS;
    protected readonly jobOptions = { attempts: 1, removeOnComplete: true, removeOnFail: true };

    async process(){
        await sweep();
    }
}
