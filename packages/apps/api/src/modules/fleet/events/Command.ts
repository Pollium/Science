import { endingOf } from '@/modules/fleet/services/commands';
import { deliver } from '@/modules/fleet/services/inbox';
import { runOf } from '@/modules/fleet/services/runs';
import PipelineModel from '@/modules/pipelines/models/Pipeline';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { CommandEnded } from '@/modules/terminals/services/run-command';
import { DefineEventGroup, Event } from '@pollium/readable/events/EventBus';

const MINUTES_PER_HOUR = 60;

const pipelines = new PipelineService();

const reportOf = (ended: CommandEnded): string => `${ended.title}, which you ran in the background, ${endingOf(ended)} after ${Math.max(1, Math.round(ended.hours * MINUTES_PER_HOUR))} minutes.\n${ended.output}`;

@DefineEventGroup('command')
export default class CommandEvents{
    @Event('ended')
    async ended(event: CommandEnded){
        if(!(await PipelineModel.existsBy({ id: event.pipelineId }))) return;
        await pipelines.addSpend(event.pipelineId, { agentId: null, tokens: 0, costUsd: 0, computeHours: event.hours });
        if(event.isDetached && await runOf(event.pipelineId) !== null) await deliver(event.agentId, reportOf(event));
    }
}
