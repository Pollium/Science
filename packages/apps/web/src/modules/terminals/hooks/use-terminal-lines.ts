import { feedOf } from '@/mock/terminals';
import { Terminal, TerminalLine } from '@science/contracts/terminals/domain';
import { useEffect, useMemo, useState } from 'react';

const SCROLLBACK = 600;

export const useTerminalLines = (terminal: Terminal): TerminalLine[] => {
    const feed = feedOf(terminal.id);
    const [tick, setTick] = useState(0);

    useEffect(() => {
        if(feed === undefined) return;
        const id = window.setInterval(() => setTick((current) => current + 1), feed.everyMs);

        return () => window.clearInterval(id);
    }, [feed]);

    return useMemo(() => {
        if(feed === undefined) return terminal.lines;
        const first = Math.max(0, tick - SCROLLBACK);
        const fresh = Array.from({ length: tick - first }, (_, index) => feed.lines(first + index)).flat();

        return [...terminal.lines, ...fresh].slice(-SCROLLBACK);
    }, [terminal.lines, feed, tick]);
};
