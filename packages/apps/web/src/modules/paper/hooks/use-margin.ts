import { monaco } from '@/modules/paper/utils/monaco';
import { Mark, Remarks } from '@/modules/paper/utils/remarks';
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
    editor: monaco.editor.IStandaloneCodeEditor | null;
    remarks: Remarks | null;
    desk: RefObject<HTMLDivElement | null>;
    rail: RefObject<HTMLDivElement | null>;
    placed: string[];
    linked: string[];
    activeId: string | null;
    isShown: boolean;
}

interface Anchor{
    mark: Mark;
    y: number;
    x: number | null;
}

const CARD_INSET = 16;
const HEADER = 26;
const GAP = 12;
const EDGE = 4;
const TAIL = 28;
const BEND = 24;
const ROW_SLACK = 3;
const EMPTY: Margin = { tops: {}, lazos: [] };

const round = (value: number): number => Math.round(value * 10) / 10;

const stack = (desired: number[], heights: number[], pivot: number): number[] => {
    const tops = [...desired];
    for(let index = pivot + 1; index < tops.length; index++) tops[index] = Math.max(desired[index], tops[index - 1] + heights[index - 1] + GAP);
    for(let index = pivot - 1; index >= 0; index--) tops[index] = Math.min(desired[index], tops[index + 1] - heights[index] - GAP);

    return tops;
};

const anchorOf = (editor: monaco.editor.IStandaloneCodeEditor, host: HTMLElement, mark: Mark): Anchor => {
    const boxes = [...host.querySelectorAll(`.remark-${mark.id}`)].map((node) => node.getBoundingClientRect()).filter((box) => box.height > 0);
    if(boxes.length > 0){
        const top = Math.min(...boxes.map((box) => box.top));
        const row = boxes.filter((box) => box.top - top < ROW_SLACK);
        const height = Math.max(...row.map((box) => box.height));

        return { mark, y: top + height / 2, x: Math.max(...row.map((box) => box.right)) };
    }
    const lineHeight = editor.getOption(monaco.editor.EditorOption.lineHeight);
    const y = host.getBoundingClientRect().top + editor.getTopForLineNumber(mark.range.startLineNumber) - editor.getScrollTop() + lineHeight / 2;

    return { mark, y, x: null };
};

export const useMargin = ({ editor, remarks, desk, rail, placed, linked, activeId, isShown }: MarginInput) => {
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
        const host = editor?.getDomNode() ?? null;
        const commit = (next: Margin) => {
            const key = JSON.stringify(next);
            if(key === last.current) return;
            last.current = key;
            setMargin(next);
        };
        if(editor === null || host === null || remarks === null || deskNode === null || railNode === null || !isShown){
            commit(EMPTY);
            return;
        }
        const deskBox = deskNode.getBoundingClientRect();
        const railBox = railNode.getBoundingClientRect();
        const hostBox = host.getBoundingClientRect();
        const isSourceShown = hostBox.width > 0;
        const ids = placedKey.split(',');
        const anchors = remarks.marks().filter((mark) => ids.includes(mark.id)).map((mark) => anchorOf(editor, host, mark));
        const desired = anchors.map((anchor) => isSourceShown ? anchor.y - railBox.top - HEADER : GAP);
        const heights = anchors.map((anchor) => cards.current.get(anchor.mark.id)?.offsetHeight ?? 0);
        const pivot = isSourceShown ? Math.max(0, anchors.findIndex((anchor) => anchor.mark.id === activeId)) : 0;
        const placedTops = stack(desired, heights, pivot);
        const tops = Object.fromEntries(anchors.map((anchor, index) => [anchor.mark.id, round(placedTops[index])]));
        const bendX = railBox.left - deskBox.left;
        const endX = bendX + CARD_INSET;
        const linkedIds = linkedKey.split(',');
        const lazos = anchors.flatMap((anchor, index): Lazo[] => {
            if(!isSourceShown || anchor.x === null || !linkedIds.includes(anchor.mark.id)) return [];
            if(anchor.y < hostBox.top + EDGE || anchor.y > hostBox.bottom - EDGE) return [];
            const y = anchor.y - deskBox.top;
            const endY = railBox.top - deskBox.top + placedTops[index] + HEADER;
            if(endY < railBox.top - deskBox.top || endY > railBox.bottom - deskBox.top) return [];
            const x = anchor.x - deskBox.left + EDGE;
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
    }, [editor, remarks, desk, rail, placedKey, linkedKey, activeId, isShown]);

    const schedule = useCallback(() => {
        cancelAnimationFrame(frame.current);
        frame.current = requestAnimationFrame(() => {
            frame.current = requestAnimationFrame(measure);
        });
    }, [measure]);

    useEffect(() => {
        schedule();
        const watcher = new ResizeObserver(schedule);
        for(const node of [desk.current, rail.current, ...cards.current.values()]){
            if(node !== null) watcher.observe(node);
        }
        observer.current = watcher;
        const events = editor === null ? [] : [
            editor.onDidScrollChange(schedule),
            editor.onDidLayoutChange(schedule),
            editor.onDidContentSizeChange(schedule),
            editor.onDidChangeModelContent(schedule),
            editor.onDidChangeModelDecorations(schedule)
        ];

        return () => {
            watcher.disconnect();
            for(const event of events) event.dispose();
            cancelAnimationFrame(frame.current);
        };
    }, [editor, desk, rail, schedule]);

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
