import { ReviewItem, ReviewState } from '@science/contracts/reviews/domain';

export interface Verdict{
    state: ReviewState;
    signed: string[];
}

const verdicts = new Map<string, Verdict>();
const listeners = new Set<() => void>();

export const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener);

    return () => listeners.delete(listener);
};

export const verdictOf = (item: ReviewItem): Verdict => {
    const known = verdicts.get(item.id);
    if(known !== undefined) return known;
    const fresh = { state: item.state, signed: [] };
    verdicts.set(item.id, fresh);

    return fresh;
};

export const setVerdict = (id: string, verdict: Verdict): void => {
    verdicts.set(id, verdict);
    for(const listener of listeners) listener();
};
