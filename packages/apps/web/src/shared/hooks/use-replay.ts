import { useEffect, useState } from 'react';

export const useReplay = <T>(items: T[], everyMs: number): T[] => {
    const [shown, setShown] = useState(0);

    useEffect(() => {
        if(shown >= items.length) return;

        const id = setTimeout(() => setShown((current) => current + 1), everyMs);

        return () => clearTimeout(id);
    }, [shown, items.length, everyMs]);

    return items.slice(0, shown);
};
