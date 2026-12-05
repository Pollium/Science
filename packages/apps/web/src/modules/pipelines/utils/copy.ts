import { toast } from '@heroui/react';
import { copyFor } from '@pollium/readable-react/errors/copy';
import { AgentErrors } from '@science/contracts/agents/errors';
import { LiteratureErrors } from '@science/contracts/literature/errors';
import { PipelineErrors } from '@science/contracts/pipelines/errors';
import { ReviewErrors } from '@science/contracts/reviews/errors';
import { TaskErrors } from '@science/contracts/tasks/errors';

const pipelineCopy = copyFor(PipelineErrors, {
    NotFound: 'This pipeline no longer exists.',
    Finished: 'This pipeline has finished.',
    Untitled: 'The pipeline needs a title.',
    ProjectMissing: 'Choose the project first.',
    UnknownTemplate: 'That template is not in the catalogue.',
    UnknownCluster: 'That machine is not connected to this lab.',
    UnknownGateway: 'That gateway is not set up in this lab.'
});

const agentCopy = copyFor(AgentErrors, {
    NotFound: 'That agent is not in this fleet.',
    EmptyMessage: 'Write something first.'
});

const taskCopy = copyFor(TaskErrors, {
    NotFound: 'That task no longer exists.',
    Untitled: 'Say what the task is first.'
});

const reviewCopy = copyFor(ReviewErrors, {
    NotFound: 'That review no longer exists.',
    Decided: 'Someone already decided this one.',
    NoteMissing: 'Say what the fleet should change.',
    CommentNotFound: 'That comment no longer exists.'
});

const literatureCopy = copyFor(LiteratureErrors, {
    QuestionNotFound: 'That question is not in this pipeline.'
});

const fleetCopy = pipelineCopy.with(agentCopy, taskCopy, reviewCopy, literatureCopy);

export const toastFailure = (cause: unknown): void => {
    if(!(cause instanceof Error)) throw cause;
    toast(fleetCopy(cause) ?? cause.message);
};
