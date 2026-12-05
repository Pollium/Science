import { heardTask } from '@/modules/fleet/services/heard';
import { runOf } from '@/modules/fleet/services/runs';
import { TaskRequested } from '@/modules/tasks/services/tasks';
import { DefineEventGroup, Event } from '@pollium/readable/events/EventBus';

@DefineEventGroup('task')
export default class TaskEvents{
    @Event('requested')
    async requested(event: TaskRequested){
        if(await runOf(event.pipelineId) === null) return;
        await heardTask(event);
    }
}
