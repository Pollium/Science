import { MessageSent } from '@/modules/agents/services/agents';
import { heardMessage } from '@/modules/fleet/services/heard';
import { runOf } from '@/modules/fleet/services/runs';
import { DefineEventGroup, Event } from '@pollium/readable/events/EventBus';

@DefineEventGroup('message')
export default class MessageEvents{
    @Event('sent')
    async sent(event: MessageSent){
        if(await runOf(event.pipelineId) === null) return;
        await heardMessage(event);
    }
}
