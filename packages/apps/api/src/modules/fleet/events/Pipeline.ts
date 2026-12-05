import { removeWorkspace, resumeRun, startRun } from '@/modules/fleet/services/runs';
import { isFleetEnabled } from '@/modules/fleet/services/enabled';
import { PipelineEvent } from '@/modules/pipelines/services/pipelines';
import { DefineEventGroup, Event } from '@pollium/readable/events/EventBus';

@DefineEventGroup('pipeline')
export default class PipelineEvents{
    @Event('created')
    async created({ labId, pipelineId }: PipelineEvent){
        await startRun(labId, pipelineId);
    }

    @Event('resumed')
    async resumed({ pipelineId }: PipelineEvent){
        await resumeRun(pipelineId);
    }

    @Event('removed')
    async removed({ pipelineId }: PipelineEvent){
        if(!isFleetEnabled()) return;
        await removeWorkspace(pipelineId);
    }
}
