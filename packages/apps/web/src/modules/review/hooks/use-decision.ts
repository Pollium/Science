import { toastFailure } from '@/modules/pipelines/utils/copy';
import { setSigned, signedOf, subscribe } from '@/modules/review/utils/store';
import { toast } from '@heroui/react';
import { setData, updateData } from '@pollium/readable-react/query/data';
import { useMutation } from '@pollium/readable-react/query/useMutation';
import { agentRoutes } from '@science/contracts/agents/routes';
import { ReviewItem, ReviewOutcome, ReviewState } from '@science/contracts/reviews/domain';
import { reviewRoutes } from '@science/contracts/reviews/routes';
import { useSyncExternalStore } from 'react';

const TOAST: Record<ReviewOutcome, string> = {
    approved: 'Approved. The fleet carries on from here.',
    changes: 'Sent back to the lead with your note.',
    rejected: 'Rejected. The fleet records why and does not pursue it.',
    delegated: 'Left to the agent. It decides on its own and tells you what it chose.'
};

const withState = (reviews: ReviewItem[], id: string, state: ReviewState): ReviewItem[] => reviews.map((review) => review.id === id ? { ...review, state } : review);

export const useDecision = (item: ReviewItem) => {
    const signed = useSyncExternalStore(subscribe, () => signedOf(item.id));
    const decision = useMutation(reviewRoutes.decide, {
        path: { id: item.pipelineId, reviewId: item.id },
        invalidates: [reviewRoutes.list, agentRoutes.list],
        optimistic: ({ state }) => {
            const inPipeline = setData(reviewRoutes.ofPipeline, { path: { id: item.pipelineId } }, (reviews) => reviews === undefined ? undefined : withState(reviews, item.id, state));
            const inLab = updateData(reviewRoutes.list, (reviews) => withState(reviews, item.id, state));

            return () => {
                inPipeline();
                inLab();
            };
        }
    });

    const toggle = (claimId: string) => setSigned(item.id, signed.includes(claimId) ? signed.filter((entry) => entry !== claimId) : [...signed, claimId]);

    const send = async (state: ReviewOutcome, note: string) => {
        try{
            await decision.run({ body: { state, note } });
            toast(TOAST[state]);
        }catch(cause: unknown){
            toastFailure(cause);
        }
    };

    return {
        state: item.state,
        signed,
        isOpen: item.state === 'waiting',
        left: item.claims.length - signed.length,
        toggle,
        decide: (state: ReviewOutcome, note: string) => void send(state, note)
    };
};
