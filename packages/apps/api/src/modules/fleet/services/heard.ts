import AgentModel from '@/modules/agents/models/Agent';
import AgentMessageModel from '@/modules/agents/models/AgentMessage';
import { MessageSent } from '@/modules/agents/services/agents';
import { deliver } from '@/modules/fleet/services/inbox';
import { taskNumberOf } from '@/modules/fleet/services/tools/tasks';
import CandidateQuestionModel from '@/modules/literature/models/CandidateQuestion';
import { QuestionChosen } from '@/modules/literature/services/literature';
import PaperCommentModel from '@/modules/reviews/models/PaperComment';
import { CommentDecided } from '@/modules/reviews/services/comments';
import PipelineTaskModel from '@/modules/tasks/models/PipelineTask';
import { TaskRequested } from '@/modules/tasks/services/tasks';
import { CommentDecision } from '@science/contracts/reviews/domain';

const COMMENT_WORDS: Record<CommentDecision, string> = {
    open: 'reopened',
    applied: 'applied',
    approved: 'approved',
    dismissed: 'dismissed'
};

const orchestratorOf = (pipelineId: string): Promise<AgentModel> => AgentModel.findOneByOrFail({ pipelineId, role: 'orchestrator' });

export const heardMessage = async ({ messageId, toId }: MessageSent) => {
    const message = await AgentMessageModel.findOneByOrFail({ id: messageId });
    await deliver(toId, `The researcher wrote to you: ${message.body}`);
};

export const heardTask = async ({ pipelineId, taskId, ownerId }: TaskRequested) => {
    const task = await PipelineTaskModel.findOneByOrFail({ id: taskId });
    const number = taskNumberOf(task);
    if(ownerId !== null) return deliver(ownerId, `The researcher gave you task ${number}: ${task.title}`);
    const orchestrator = await orchestratorOf(pipelineId);
    await deliver(orchestrator.id, `The researcher added task ${number}, "${task.title}", without an owner. Give it to the agent that should do it.`);
};

export const heardQuestion = async ({ pipelineId, questionId }: QuestionChosen) => {
    const question = await CandidateQuestionModel.findOneByOrFail({ id: questionId });
    const orchestrator = await orchestratorOf(pipelineId);
    await deliver(orchestrator.id, `The researcher chose question ${question.position + 1}: "${question.text}"`);
};

export const heardComment = async ({ pipelineId, commentId, decision }: CommentDecided) => {
    const comment = await PaperCommentModel.findOneByOrFail({ id: commentId });
    const author = await AgentModel.findOne({ where: { pipelineId, role: comment.author }, order: { createdAt: 'ASC' } });
    if(author === null) return;
    const apply = decision === 'approved' && comment.isRewrite ? ` Nobody applies a rewrite for you on autopilot, so replace those lines in the file yourself with this text, taking the lines as the file has them now:\n${comment.proposal}` : '';
    await deliver(author.id, `The researcher ${COMMENT_WORDS[decision]} your comment on ${comment.file}, lines ${comment.from} to ${comment.to}: "${comment.body}"${apply}`);
};
