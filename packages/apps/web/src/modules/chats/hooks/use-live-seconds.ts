import { useEffect, useState } from 'react';

const SECOND_MS = 1_000;

export const useLiveSeconds = (isLive: boolean, since: string): number => {
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        if(!isLive) return;
        const id = window.setInterval(() => setNow(Date.now()), SECOND_MS);

        return () => window.clearInterval(id);
    }, [isLive]);

    return Math.max(0, Math.round((now - Date.parse(since)) / SECOND_MS));
};
