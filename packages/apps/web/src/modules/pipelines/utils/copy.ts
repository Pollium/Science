import { toast } from '@heroui/react';
import { copyFor } from '@pollium/readable-react/errors/copy';
import { ApiError } from '@pollium/readable-react/http/ApiError';
import { AgentErrors } from '@science/contracts/agents/errors';
import { LiteratureErrors } from '@science/contracts/literature/errors';
import { PipelineErrors } from '@science/contracts/pipelines/errors';
import { ProjectErrors } from '@science/contracts/projects/errors';
import { ARCHIVE_BYTES, FILE_BYTES, MAX_ENTRIES, MEGABYTE, PROJECT_BYTES } from '@science/contracts/projects/limits';
import { ReviewErrors } from '@science/contracts/reviews/errors';
import { TaskErrors } from '@science/contracts/tasks/errors';

const pipelineCopy = copyFor(PipelineErrors, {
    NotFound: 'This pipeline no longer exists.',
    Finished: 'This pipeline has finished.',
    Untitled: 'The pipeline needs a title.',
    ProjectMissing: 'Choose the project first.',
    UnknownTemplate: 'That template is not in the catalogue.',
    UnknownCluster: 'That machine is not connected to this lab.',
    UnknownGateway: 'That gateway is not set up in this lab.',
    Moving: 'The workspace is being moved. Wait for it to finish.',
    NotPaused: 'Pause the pipeline first, so nothing changes while its files are copied.',
    Busy: 'A command or an agent is still working. Wait for it to stop, or stop it, then try again.',
    ClusterOffline: 'That machine is offline. Connect its runner first.'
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

const projectCopy = copyFor(ProjectErrors, {
    NotFound: 'Another pipeline already started from this project. Choose it again.',
    Unreadable: 'This could not be read as a .zip archive.',
    PathOutside: 'The archive holds a path that leads out of the project folder.',
    NotRegular: 'The archive holds a link or a special file, and a project carries only regular files.',
    FileTooLarge: `A file is over ${FILE_BYTES / MEGABYTE} MB, the most one file can be.`,
    TooLarge: `The project is over ${PROJECT_BYTES / MEGABYTE} MB once unpacked.`,
    TooManyFiles: `The archive holds more than ${MAX_ENTRIES.toLocaleString('en')} files.`,
    NoMainFile: 'No .tex file in the project starts with \\documentclass, so there is no paper to build.',
    MainTaken: 'The main file is not called main.tex and another main.tex sits beside it. Rename one of them and choose the project again.'
});

const fleetCopy = pipelineCopy.with(agentCopy, taskCopy, reviewCopy, literatureCopy, projectCopy);

const ARCHIVE_TOO_LARGE = 'Request::FileTooLarge';
const ARCHIVE_TOO_LARGE_COPY = `The archive is over ${ARCHIVE_BYTES / MEGABYTE} MB.`;

export const toastFailure = (cause: unknown): void => {
    if(!(cause instanceof Error)) throw cause;
    toast(fleetCopy(cause) ?? cause.message);
};

export const uploadFailureOf = (error: Error): string => {
    if(error instanceof ApiError && error.code === ARCHIVE_TOO_LARGE) return ARCHIVE_TOO_LARGE_COPY;

    return fleetCopy(error) ?? error.message;
};

export const detailOf = (error: Error): string => {
    if(!(error instanceof ApiError) || !error.message.startsWith(`${error.code}:`)) return '';

    return error.message.slice(error.code.length + 1);
};
