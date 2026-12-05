import { ReviewKind } from '@science/contracts/reviews/domain';

export interface Decision{
    ask: string;
    subject: string;
    approve: string;
    outcome: string;
}

export const DECISION: Record<ReviewKind, Decision> = {
    paper: { ask: 'Can this paper leave the workspace?', subject: 'The paper you sign off', approve: 'Approve and export', outcome: 'The fleet builds the final PDF and the LaTeX bundle, and the paper can leave the workspace.' },
    question: { ask: 'Should the fleet spend compute on this question?', subject: 'The question the fleet would answer', approve: 'Approve the question', outcome: 'The fleet commits to this question and starts the experiments on your machines.' },
    figure: { ask: 'Does this figure go into the paper?', subject: 'The figure', approve: 'Approve the figure', outcome: 'The writer places the figure in the paper as it is, and the figures agent moves on.' },
    claim: { ask: 'Does this claim go into the paper?', subject: 'The claim', approve: 'Approve the claim', outcome: 'The claim goes into the paper with its evidence.' },
    limit: { ask: 'Should the fleet go past its limit?', subject: 'What the fleet has spent', approve: 'Raise the limit and resume', outcome: 'The limit it reached grows by as much as you first set, and the fleet carries on from where it stopped.' }
};
