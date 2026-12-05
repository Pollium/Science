export type ReviewKind = 'paper' | 'question' | 'claim' | 'figure' | 'limit';

export type ReviewState = 'waiting' | 'approved' | 'changes' | 'rejected' | 'delegated';

export type ReviewOutcome = Exclude<ReviewState, 'waiting'>;

export interface Claim{
    id: string;
    text: string;
    evidence: string;
    strength: 'strong' | 'moderate' | 'weak';
}

export interface ReviewItem{
    id: string;
    pipelineId: string;
    agentId: string;
    kind: ReviewKind;
    title: string;
    summary: string;
    state: ReviewState;
    claims: Claim[];
    figure: string | null;
    requestedAt: string;
}

export interface ReviewDecision{
    state: ReviewOutcome;
    note: string;
}

export type CommentAuthor = 'editor' | 'reviewer' | 'figures' | 'citations';

export type CommentDecision = 'open' | 'applied' | 'approved' | 'dismissed';

export interface PaperComment{
    id: string;
    pipelineId: string;
    author: CommentAuthor;
    file: string;
    from: number;
    to: number;
    body: string;
    proposal: string;
    isRewrite: boolean;
    decision: CommentDecision;
}

export interface CommentDecisionInput{
    decision: CommentDecision;
}
