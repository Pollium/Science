import { AgentChange } from '@/modules/agents/services/agents';
import { ReviewKind, ReviewOutcome } from '@science/contracts/reviews/domain';

const AFTER_APPROVAL: Record<ReviewKind, string> = {
    question: 'Starting the experiments you approved',
    paper: 'Exporting the paper you approved',
    figure: 'Placing the figure you approved in the paper',
    claim: 'Carrying on with the claim you approved',
    limit: 'Carrying on under the limit you raised'
};

const AFTER: Record<Exclude<ReviewOutcome, 'approved'>, AgentChange> = {
    rejected: { status: 'idle', task: 'Recording why you rejected it' },
    changes: { status: 'working', task: 'Working on the changes you asked for' },
    delegated: { status: 'working', task: 'Deciding on its own, and will tell you what it chose' }
};

export const handOffOf = (kind: ReviewKind, state: ReviewOutcome): AgentChange => state === 'approved' ? { status: 'working', task: AFTER_APPROVAL[kind] } : AFTER[state];
