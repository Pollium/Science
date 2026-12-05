import { deliverDecision } from '@/modules/fleet/services/decisions';
import { runOf } from '@/modules/fleet/services/runs';
import { ReviewDecided } from '@/modules/reviews/services/reviews';
import { DefineEventGroup, Event } from '@pollium/readable/events/EventBus';

@DefineEventGroup('review')
export default class ReviewEvents{
    @Event('decided')
    async decided(event: ReviewDecided){
        const run = await runOf(event.pipelineId);
        if(run === null) return;
        await deliverDecision(run, event);
    }
}
