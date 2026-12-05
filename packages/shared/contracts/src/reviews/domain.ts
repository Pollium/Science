export type ReviewKind = 'paper' | 'question' | 'claim' | 'figure';

export type ReviewState = 'waiting' | 'approved' | 'changes' | 'rejected' | 'delegated';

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
    requestedAt: string;
}

export type CommentAuthor = 'editor' | 'reviewer' | 'figures' | 'citations';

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
}
