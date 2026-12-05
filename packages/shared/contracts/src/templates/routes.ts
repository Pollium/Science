import { get } from '@pollium/readable-contracts/routing';
import { PaperTemplate } from './domain';

export const templateRoutes = {
    list: get<PaperTemplate[]>('/templates'),
    read: get<PaperTemplate>('/templates/:id')
};
