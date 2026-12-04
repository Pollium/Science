import { snapshot, subscribe } from '@/modules/ideas/utils/store';
import { Idea } from '@science/contracts/ideas/domain';
import { useSyncExternalStore } from 'react';

export const useIdeas = (): Idea[] => useSyncExternalStore(subscribe, snapshot);

export const useIdea = (id: string): Idea | undefined => useIdeas().find((idea) => idea.id === id);
