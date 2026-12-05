import { get } from '@pollium/readable-contracts/routing';
import { PaperDraft } from './domain';

export const paperRoutes = {
    drafts: get<PaperDraft[]>('/pipelines/:id/drafts')
};
