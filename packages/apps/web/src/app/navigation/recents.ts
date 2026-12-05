import { everyPlace } from '@/app/navigation/places';
import { ideaOf } from '@/modules/ideas/utils/store';
import { parsed } from '@/shared/utils/json';
import { pipelineById } from '@/mock/pipelines';
import { sectionsOf, tabOf } from '@/modules/pipelines/utils/tabs';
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

const recentOf = (pathname: string, search: string): Recent | null => {
    const [, root = '', id = ''] = pathname.split('/');
    if(root === 'pipelines' && id === 'new') return { to: pathname, section: 'Pipelines', name: 'New pipeline' };
    if(root === 'pipelines' && id !== ''){
        const pipeline = pipelineById(id);
        if(pipeline === undefined) return null;
        const tab = tabOf(search);

        return { to: `${pathname}${search}`, section: sectionsOf(pipeline).find((section) => section.id === tab)?.label ?? 'Fleet', name: pipeline.title };
    }
    if(root === 'ideas' && id !== ''){
        const idea = ideaOf(id);

        return idea === undefined ? null : { to: pathname, section: 'Ideas', name: idea.title };
    }
    const place = everyPlace.find((entry) => entry.to === pathname);

    return place === undefined || place.to === '/' ? null : { to: pathname, section: '', name: place.label };
};

export const visit = (pathname: string, search: string) => {
    const recent = recentOf(pathname, search);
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
