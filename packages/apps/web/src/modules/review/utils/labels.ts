import { Claim, ReviewKind, ReviewState } from '@science/contracts/reviews/domain';

export const REVIEW_KIND_LABEL: Record<ReviewKind, string> = {
    paper: 'Paper',
    question: 'Question',
    claim: 'Claim',
    figure: 'Figure',
    limit: 'Limit'
};

export const REVIEW_STATE_LABEL: Record<ReviewState, string> = {
    waiting: 'Needs you',
    approved: 'Approved',
    changes: 'Sent back',
    rejected: 'Rejected',
    delegated: 'Left to the agent'
};

export const STRENGTH_LABEL: Record<Claim['strength'], string> = {
    strong: 'Strong evidence',
    moderate: 'Inferred',
    weak: 'Weak'
};
