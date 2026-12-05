import { CommentAuthor } from '@science/contracts/reviews/domain';

export type Decision = 'open' | 'applied' | 'approved' | 'dismissed';

export const DECISION_LABEL: Record<Decision, string> = {
    open: '',
    applied: 'Applied',
    approved: 'Approved',
    dismissed: 'Dismissed'
};

export const AUTHOR: Record<CommentAuthor, string> = {
    editor: 'Editor',
    reviewer: 'Reviewer 2',
    figures: 'Figures',
    citations: 'Citations'
};
