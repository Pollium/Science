import { applyTasks } from '@/modules/pipelines/utils/tasks';
import { inList, upsert } from '@/shared/utils/lists';
import { useChannel } from '@pollium/readable-react/live/useChannel';
import { setData } from '@pollium/readable-react/query/data';
import { agentRoutes } from '@science/contracts/agents/routes';
import { literatureRoutes } from '@science/contracts/literature/routes';
import { paperRoutes } from '@science/contracts/papers/routes';
import { liveGateway } from '@science/contracts/pipelines/live';
import { reviewRoutes } from '@science/contracts/reviews/routes';
import { TaskEvent } from '@science/contracts/tasks/domain';
import { taskRoutes } from '@science/contracts/tasks/routes';

const pipelineOf = (event: TaskEvent): string => event.kind === 'add' ? event.task.pipelineId : event.pipelineId;

const of = (pipelineId: string) => ({ path: { id: pipelineId } });

export const usePipelineLive = (pipelineId: string) => {
    useChannel(liveGateway, {
        'agent.changed': (agent) => setData(agentRoutes.list, of(agent.pipelineId), inList((agents) => upsert(agents, agent, 'last'))),
        'message.posted': (message) => setData(agentRoutes.messages, of(message.pipelineId), inList((messages) => upsert(messages, message, 'last'))),
        'task.changed': (event) => setData(taskRoutes.list, of(pipelineOf(event)), inList((tasks) => applyTasks(tasks, [event]))),
        'question.changed': (question) => setData(literatureRoutes.questions, of(question.pipelineId), inList((questions) => upsert(questions, question, 'last'))),
        'paper.changed': ({ pipelineId, paper }) => setData(literatureRoutes.papers, of(pipelineId), inList((papers) => upsert(papers, paper, 'last'))),
        'comment.changed': (comment) => setData(reviewRoutes.comments, of(comment.pipelineId), inList((comments) => upsert(comments, comment, 'last'))),
        'draft.changed': (draft) => setData(paperRoutes.drafts, of(draft.pipelineId), [draft])
    }, { join: ['pipeline.watch', { pipelineId }, 'pipeline.leave'] });
};
