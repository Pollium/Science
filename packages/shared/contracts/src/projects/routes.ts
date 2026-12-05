import { post } from '@pollium/readable-contracts/routing';
import { ProjectUpload } from './domain';

export const PROJECT_FIELD = 'project';

export const projectRoutes = {
    upload: post<FormData, ProjectUpload>('/projects')
};
