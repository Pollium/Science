import { gateway } from '@pollium/readable-contracts/gateway';
import { Agent, AgentMessage } from '../agents/domain';
import { CandidateQuestion, PipelinePaper } from '../literature/domain';
import { PaperDraft } from '../papers/domain';
import { PaperComment, ReviewItem } from '../reviews/domain';
import { TaskEvent } from '../tasks/domain';
import { Pipeline, RemovedPipeline } from './domain';

export interface LabFrames{
    'pipeline.changed': Pipeline;
    'pipeline.removed': RemovedPipeline;
    'review.changed': ReviewItem;
}

export interface PipelineFrames{
    'agent.changed': Agent;
    'message.posted': AgentMessage;
    'task.changed': TaskEvent;
    'question.changed': CandidateQuestion;
    'paper.changed': PipelinePaper;
    'comment.changed': PaperComment;
    'draft.changed': PaperDraft;
}

export type LiveFrames = LabFrames & PipelineFrames;

export interface PipelineWatch{
    pipelineId: string;
}

export interface LiveMessages{
    'pipeline.watch': PipelineWatch;
    'pipeline.leave': PipelineWatch;
}

export const liveGateway = gateway<LiveFrames, LiveMessages>('/live');
