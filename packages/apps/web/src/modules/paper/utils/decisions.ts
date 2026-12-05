import { CommentAuthor, CommentDecision } from '@science/contracts/reviews/domain';

export const DECISION_LABEL: Record<CommentDecision, string> = {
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
