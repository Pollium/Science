import { monaco } from '@/modules/paper/utils/monaco';

export interface Span{
    id: string;
    from: number;
    to: number;
}

export interface Mark{
    id: string;
    range: monaco.Range;
}

interface Paint{
    activeId: string | null;
    hidden: string[];
    errorLines: number[];
}

const TRACK = { stickiness: monaco.editor.TrackedRangeStickiness.AlwaysGrowsWhenTypingAtEdges };

export class Remarks{
    readonly #model: monaco.editor.ITextModel;
    readonly #trackers = new Map<string, string>();
    #painted: string[] = [];

    constructor(model: monaco.editor.ITextModel, spans: Span[]){
        this.#model = model;
        const placed = spans.filter((span) => span.from > 0);
        const ids = model.deltaDecorations([], placed.map((span) => ({ range: this.#linesOf(span.from, span.to), options: TRACK })));
        placed.forEach((span, index) => this.#trackers.set(span.id, ids[index]));
    }

    #linesOf(from: number, to: number): monaco.Range{
        const count = this.#model.getLineCount();
        const first = Math.min(Math.max(from, 1), count);
        const last = Math.min(Math.max(to, first), count);

        return new monaco.Range(first, 1, last, this.#model.getLineMaxColumn(last));
    }

    marks(): Mark[]{
        return [...this.#trackers].flatMap(([id, tracker]) => {
            const range = this.#model.getDecorationRange(tracker);

            return range === null ? [] : [{ id, range }];
        }).sort((left, right) => left.range.startLineNumber - right.range.startLineNumber);
    }

    markOf(id: string): Mark | undefined{
        return this.marks().find((mark) => mark.id === id);
    }

    markAt(position: monaco.IPosition): Mark | undefined{
        return this.marks().find((mark) => !mark.range.isEmpty() && mark.range.containsPosition(position));
    }

    move(id: string, range: monaco.IRange): void{
        const tracker = this.#trackers.get(id);
        if(tracker === undefined) return;
        const [next] = this.#model.deltaDecorations([tracker], [{ range, options: TRACK }]);
        this.#trackers.set(id, next);
    }

    paint({ activeId, hidden, errorLines }: Paint): void{
        const remarks = this.marks().filter((mark) => !mark.range.isEmpty() && !hidden.includes(mark.id)).map((mark) => ({
            range: mark.range,
            options: { inlineClassName: `paper-remark remark-${mark.id}${mark.id === activeId ? ' paper-remark-active' : ''}` }
        }));
        const errors = errorLines.filter((line) => line >= 1 && line <= this.#model.getLineCount()).map((line) => ({
            range: new monaco.Range(line, 1, line, 1),
            options: { isWholeLine: true, className: 'paper-error-line' }
        }));
        this.#painted = this.#model.deltaDecorations(this.#painted, [...remarks, ...errors]);
    }
}
