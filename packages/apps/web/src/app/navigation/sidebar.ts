import { useSyncExternalStore } from 'react';

const KEY = 'science.sidebar';
const listeners = new Set<() => void>();

const read = (): boolean => {
    try{
        return localStorage.getItem(KEY) === 'collapsed';
    }catch{
        return false;
    }
};

let isCollapsed = read();

export const toggleSidebar = () => {
    isCollapsed = !isCollapsed;
    try{
        localStorage.setItem(KEY, isCollapsed ? 'collapsed' : 'open');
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

export const useSidebarCollapsed = (): boolean => useSyncExternalStore(subscribe, () => isCollapsed);
