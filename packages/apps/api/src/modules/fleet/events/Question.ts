import { heardQuestion } from '@/modules/fleet/services/heard';
import { runOf } from '@/modules/fleet/services/runs';
import { QuestionChosen } from '@/modules/literature/services/literature';
import { DefineEventGroup, Event } from '@pollium/readable/events/EventBus';

@DefineEventGroup('question')
export default class QuestionEvents{
    @Event('chosen')
    async chosen(event: QuestionChosen){
        if(await runOf(event.pipelineId) === null) return;
        await heardQuestion(event);
    }
}
