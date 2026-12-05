import { setVerdict, subscribe, verdictOf } from '@/modules/review/utils/store';
import { toast } from '@heroui/react';
import { ReviewItem, ReviewState } from '@science/contracts/reviews/domain';
import { useSyncExternalStore } from 'react';

export type Outcome = Exclude<ReviewState, 'waiting'>;

const TOAST: Record<Outcome, string> = {
    approved: 'Approved. The fleet carries on from here.',
    changes: 'Sent back to the lead with your note.',
    rejected: 'Rejected. The fleet records why and does not pursue it.',
    delegated: 'Left to the agent. It decides on its own and tells you what it chose.'
};

export const useDecision = (item: ReviewItem) => {
    const verdict = useSyncExternalStore(subscribe, () => verdictOf(item));

    const toggle = (claimId: string) => setVerdict(item.id, {
        ...verdict,
        signed: verdict.signed.includes(claimId) ? verdict.signed.filter((entry) => entry !== claimId) : [...verdict.signed, claimId]
    });

    const decide = (state: Outcome) => {
        setVerdict(item.id, { ...verdict, state });
        toast(TOAST[state]);
    };

    return {
        state: verdict.state,
        signed: verdict.signed,
        isOpen: verdict.state === 'waiting',
        left: item.claims.length - verdict.signed.length,
        toggle,
        decide
    };
};
