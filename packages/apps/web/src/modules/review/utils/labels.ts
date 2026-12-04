import { Claim, ReviewKind, ReviewState } from '@science/contracts/reviews/domain';
import { ChartSpline, FileText, LucideIcon, MessageCircleQuestion, Quote } from 'lucide-react';

export const REVIEW_KIND_LABEL: Record<ReviewKind, string> = {
    paper: 'Paper',
    question: 'Question',
    claim: 'Claim',
    figure: 'Figure'
};

export const REVIEW_KIND_ICON: Record<ReviewKind, LucideIcon> = {
    paper: FileText,
    question: MessageCircleQuestion,
    claim: Quote,
    figure: ChartSpline
};

export const REVIEW_STATE_LABEL: Record<ReviewState, string> = {
    waiting: 'Waiting for you',
    approved: 'Approved',
    changes: 'Sent back',
    rejected: 'Rejected'
};

export const STRENGTH_LABEL: Record<Claim['strength'], string> = {
    strong: 'Strong evidence',
    moderate: 'Inferred',
    weak: 'Weak'
};
