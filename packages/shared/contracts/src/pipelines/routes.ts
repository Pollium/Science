import { del, get, post } from '@pollium/readable-contracts/routing';
import { CreatePipelineInput, Pipeline } from './domain';

export const pipelineRoutes = {
    list: get<Pipeline[]>('/pipelines'),
    read: get<Pipeline>('/pipelines/:id'),
    create: post<CreatePipelineInput, Pipeline>('/pipelines'),
    pause: post<never, Pipeline>('/pipelines/:id/pause'),
    resume: post<never, Pipeline>('/pipelines/:id/resume'),
    remove: del('/pipelines/:id')
};
