import { everyPlace } from '@/app/navigation/places';
import { parsed } from '@/shared/utils/json';
import { sectionLabel, tabOf } from '@/modules/pipelines/utils/tabs';
import { prefetch } from '@pollium/readable-react/query/useQuery';
import { chatRoutes } from '@science/contracts/chats/routes';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import typia from 'typia';
import { useSyncExternalStore } from 'react';

export interface Recent{
    to: string;
    section: string;
    name: string;
}

const KEY = 'science.recents';
const KEPT = 8;

const parseRecents = typia.json.createIsParse<Recent[]>();

const load = (): Recent[] => {
    try{
        return parsed(parseRecents, localStorage.getItem(KEY) ?? '[]') ?? [];
    }catch{
        return [];
    }
};

let recents = load();
const listeners = new Set<() => void>();

const recentOf = async (pathname: string, search: string): Promise<Recent | null> => {
    const [, root = '', id = ''] = pathname.split('/');
    if(root === 'pipelines' && id === 'new') return { to: pathname, section: 'Pipelines', name: 'New pipeline' };
    if(root === 'pipelines' && id !== ''){
        const pipeline = await prefetch(pipelineRoutes.read, { path: { id } });

        return pipeline === null ? null : { to: `${pathname}${search}`, section: sectionLabel(tabOf(search)), name: pipeline.title };
    }
    if(root === 'chats' && id !== ''){
        const chat = await prefetch(chatRoutes.read, { path: { id } });

        return chat === null ? null : { to: pathname, section: 'Chats', name: chat.title };
    }
    const place = everyPlace.find((entry) => entry.to === pathname);

    return place === undefined || place.to === '/' ? null : { to: pathname, section: '', name: place.label };
};

export const visit = async (pathname: string, search: string) => {
    const recent = await recentOf(pathname, search);
    if(recent === null) return;
    recents = [recent, ...recents.filter((entry) => entry.to !== recent.to)].slice(0, KEPT);
    try{
        localStorage.setItem(KEY, JSON.stringify(recents));
    }catch{
        return;
    }finally{
        for(const listener of listeners) listener();
    }
};

const subscribe = (listener: () => void) => {
    listeners.add(listener);

    return () => {
        listeners.delete(listener);
    };
};

export const useRecents = (): Recent[] => useSyncExternalStore(subscribe, () => recents);
