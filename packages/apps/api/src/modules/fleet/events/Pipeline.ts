import { removeWorkspace } from '@/modules/fleet/services/removals';
import { resumeRun, startRun } from '@/modules/fleet/services/runs';
import { PipelineEvent } from '@/modules/pipelines/services/pipelines';
import CommentService from '@/modules/reviews/services/comments';
import ReviewService from '@/modules/reviews/services/reviews';
import { DefineEventGroup, Event } from '@pollium/readable/events/EventBus';

@DefineEventGroup('pipeline')
export default class PipelineEvents{
    #reviews = new ReviewService();
    #comments = new CommentService();

    @Event('created')
    async created({ labId, pipelineId }: PipelineEvent){
        await startRun(labId, pipelineId);
    }

    @Event('resumed')
    async resumed({ pipelineId }: PipelineEvent){
        await resumeRun(pipelineId);
    }

    @Event('autopiloted')
    async autopiloted({ labId, pipelineId }: PipelineEvent){
        await this.#reviews.approveWaiting(labId, pipelineId);
        await this.#comments.approveOpen(labId, pipelineId);
    }

    @Event('removed')
    async removed({ pipelineId }: PipelineEvent){
        await removeWorkspace(pipelineId);
    }
}
