import { get, post } from '@pollium/readable-contracts/routing';
import { CandidateQuestion, Paper } from './domain';

export const literatureRoutes = {
    papers: get<Paper[]>('/pipelines/:id/papers'),
    questions: get<CandidateQuestion[]>('/pipelines/:id/questions'),
    choose: post<never, CandidateQuestion>('/pipelines/:id/questions/:questionId/choice')
};
