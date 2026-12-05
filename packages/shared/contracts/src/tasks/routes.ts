import { get, post } from '@pollium/readable-contracts/routing';
import { AddTaskInput, PipelineTask } from './domain';

export const taskRoutes = {
    list: get<PipelineTask[]>('/pipelines/:id/tasks'),
    add: post<AddTaskInput, PipelineTask>('/pipelines/:id/tasks')
};
