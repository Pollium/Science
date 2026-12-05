import { subscribe, verdictOf } from '@/modules/review/utils/store';
import { ReviewItem, ReviewState } from '@science/contracts/reviews/domain';
import { useSyncExternalStore } from 'react';

export const useVerdicts = (items: ReviewItem[]): Map<string, ReviewState> => {
    useSyncExternalStore(subscribe, () => items.map((item) => verdictOf(item).state).join(','));

    return new Map(items.map((item) => [item.id, verdictOf(item).state]));
};
