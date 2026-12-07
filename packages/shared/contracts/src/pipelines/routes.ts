import { del, get, patch, post } from '@pollium/readable-contracts/routing';
import { AutopilotInput, CreatePipelineInput, MoveInput, Pipeline } from './domain';

export const pipelineRoutes = {
    list: get<Pipeline[]>('/pipelines'),
    read: get<Pipeline>('/pipelines/:id'),
    create: post<CreatePipelineInput, Pipeline>('/pipelines'),
    pause: post<never, Pipeline>('/pipelines/:id/pause'),
    resume: post<never, Pipeline>('/pipelines/:id/resume'),
    autopilot: patch<AutopilotInput, Pipeline>('/pipelines/:id/autopilot'),
    move: patch<MoveInput, Pipeline>('/pipelines/:id/cluster'),
    remove: del('/pipelines/:id')
};
