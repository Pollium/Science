import { Mark, marksIn } from '@/modules/paper/utils/marks';
import { EditorSelection } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { RefObject, useCallback, useEffect, useRef, useState } from 'react';

export interface Lazo{
    id: string;
    d: string;
    x: number;
    y: number;
    isActive: boolean;
}

interface Margin{
    tops: Record<string, number>;
    lazos: Lazo[];
}

interface MarginInput{
    view: EditorView | null;
    desk: RefObject<HTMLDivElement | null>;
    rail: RefObject<HTMLDivElement | null>;
    placed: string[];
    linked: string[];
    activeId: string | null;
    isShown: boolean;
}

const CARD_INSET = 16;
const HEADER = 26;
const GAP = 12;
const EDGE = 4;
const TAIL = 28;
const BEND = 24;
const EMPTY: Margin = { tops: {}, lazos: [] };

const round = (value: number): number => Math.round(value * 10) / 10;

const stack = (desired: number[], heights: number[], pivot: number): number[] => {
    const tops = [...desired];
    for(let index = pivot + 1; index < tops.length; index++) tops[index] = Math.max(desired[index], tops[index - 1] + heights[index - 1] + GAP);
    for(let index = pivot - 1; index >= 0; index--) tops[index] = Math.min(desired[index], tops[index + 1] - heights[index] - GAP);

    return tops;
};

const anchorOf = (view: EditorView, mark: Mark): DOMRect | null => {
    const rowEnd = view.moveToLineBoundary(EditorSelection.cursor(mark.from), true, true).head;
    const coords = view.coordsAtPos(Math.min(rowEnd, mark.to), -1);

    return coords === null ? null : new DOMRect(coords.left, coords.top, coords.right - coords.left, coords.bottom - coords.top);
};

export const useMargin = ({ view, desk, rail, placed, linked, activeId, isShown }: MarginInput) => {
    const [margin, setMargin] = useState<Margin>(EMPTY);
    const cards = useRef(new Map<string, HTMLElement>());
    const callbacks = useRef(new Map<string, (node: HTMLElement | null) => void>());
    const observer = useRef<ResizeObserver | null>(null);
    const frame = useRef(0);
    const last = useRef('');
    const placedKey = placed.join(',');
    const linkedKey = linked.join(',');

    const measure = useCallback(() => {
        const deskNode = desk.current;
        const railNode = rail.current;
        const commit = (next: Margin) => {
            const key = JSON.stringify(next);
            if(key === last.current) return;
            last.current = key;
            setMargin(next);
        };
        if(view === null || deskNode === null || railNode === null || !isShown){
            commit(EMPTY);
            return;
        }
        const deskBox = deskNode.getBoundingClientRect();
        const railBox = railNode.getBoundingClientRect();
        const scrollBox = view.scrollDOM.getBoundingClientRect();
        const ids = placedKey.split(',');
        const marks = marksIn(view).filter((mark) => ids.includes(mark.id)).sort((left, right) => left.from - right.from);
        const anchors = marks.map((mark) => {
            const box = anchorOf(view, mark);
            const block = view.lineBlockAt(mark.from);

            return { mark, box, y: box === null ? view.documentTop + block.top + view.defaultLineHeight / 2 : box.top + box.height / 2 };
        });
        const isSourceShown = scrollBox.width > 0;
        const desired = anchors.map((anchor) => isSourceShown ? anchor.y - railBox.top - HEADER : GAP);
        const heights = anchors.map((anchor) => cards.current.get(anchor.mark.id)?.offsetHeight ?? 0);
        const pivot = isSourceShown ? Math.max(0, anchors.findIndex((anchor) => anchor.mark.id === activeId)) : 0;
        const placedTops = stack(desired, heights, pivot);
        const tops = Object.fromEntries(anchors.map((anchor, index) => [anchor.mark.id, round(placedTops[index])]));
        const bendX = railBox.left - deskBox.left;
        const endX = bendX + CARD_INSET;
        const lazos = anchors.flatMap((anchor, index): Lazo[] => {
            if(!isSourceShown || anchor.box === null || !linkedKey.split(',').includes(anchor.mark.id)) return [];
            const y = anchor.y - deskBox.top;
            const endY = railBox.top - deskBox.top + placedTops[index] + HEADER;
            if(anchor.y < scrollBox.top + EDGE || anchor.y > scrollBox.bottom - EDGE) return [];
            if(endY < railBox.top - deskBox.top || endY > railBox.bottom - deskBox.top) return [];
            const x = anchor.box.right - deskBox.left + EDGE;
            const run = Math.max(x, bendX - TAIL);

            return [{
                id: anchor.mark.id,
                d: `M ${round(x)} ${round(y)} H ${round(run)} C ${round(run + BEND)} ${round(y)}, ${round(endX - BEND)} ${round(endY)}, ${round(endX)} ${round(endY)}`,
                x: round(x),
                y: round(y),
                isActive: anchor.mark.id === activeId
            }];
        });
        commit({ tops, lazos });
    }, [view, desk, rail, placedKey, linkedKey, activeId, isShown]);

    const schedule = useCallback(() => {
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(measure);
    }, [measure]);

    useEffect(() => {
        schedule();
        const watcher = new ResizeObserver(schedule);
        for(const node of [desk.current, rail.current, ...cards.current.values()]){
            if(node !== null) watcher.observe(node);
        }
        observer.current = watcher;
        const scroller = view?.scrollDOM;
        scroller?.addEventListener('scroll', schedule, { passive: true });

        return () => {
            watcher.disconnect();
            scroller?.removeEventListener('scroll', schedule);
            cancelAnimationFrame(frame.current);
        };
    }, [view, desk, rail, schedule]);

    const cardRef = useCallback((id: string) => {
        const known = callbacks.current.get(id);
        if(known !== undefined) return known;
        const callback = (node: HTMLElement | null) => {
            const previous = cards.current.get(id);
            if(previous !== undefined) observer.current?.unobserve(previous);
            if(node === null){
                cards.current.delete(id);
                return;
            }
            cards.current.set(id, node);
            observer.current?.observe(node);
        };
        callbacks.current.set(id, callback);

        return callback;
    }, []);

    return { tops: margin.tops, lazos: margin.lazos, cardRef, schedule };
};
