import { heardComment } from '@/modules/fleet/services/heard';
import { runOf } from '@/modules/fleet/services/runs';
import { CommentDecided } from '@/modules/reviews/services/comments';
import { DefineEventGroup, Event } from '@pollium/readable/events/EventBus';

@DefineEventGroup('comment')
export default class CommentEvents{
    @Event('decided')
    async decided(event: CommentDecided){
        if(await runOf(event.pipelineId) === null) return;
        await heardComment(event);
    }
}
