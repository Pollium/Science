import { StateEffect, StateField, Text } from '@codemirror/state';
import { Decoration, DecorationSet, EditorView } from '@codemirror/view';

export interface Mark{
    id: string;
    from: number;
    to: number;
}

export interface Span{
    id: string;
    from: number;
    to: number;
}

interface MarkState{
    marks: Mark[];
    activeId: string | null;
    hidden: string[];
    errorLines: number[];
    decorations: DecorationSet;
}

export const setActiveMark = StateEffect.define<string | null>();
export const setHiddenMarks = StateEffect.define<string[]>();
export const setErrorLines = StateEffect.define<number[]>();

const clamp = (doc: Text, line: number): number => Math.min(Math.max(line, 1), doc.lines);

const decorationsOf = (doc: Text, state: Omit<MarkState, 'decorations'>): DecorationSet => {
    const remarks = state.marks
        .filter((mark) => mark.from < mark.to && !state.hidden.includes(mark.id))
        .map((mark) => Decoration.mark({ class: mark.id === state.activeId ? 'cm-remark cm-remark-active' : 'cm-remark' }).range(mark.from, mark.to));
    const errors = state.errorLines
        .filter((line) => line >= 1 && line <= doc.lines)
        .map((line) => Decoration.line({ class: 'cm-error-line' }).range(doc.line(line).from));

    return Decoration.set([...remarks, ...errors], true);
};

export const markField = StateField.define<MarkState>({
    create: () => ({ marks: [], activeId: null, hidden: [], errorLines: [], decorations: Decoration.none }),
    update: (value, transaction) => {
        if(!transaction.docChanged && transaction.effects.length === 0) return value;
        const moved = transaction.docChanged ? value.marks.map((mark) => ({ ...mark, from: transaction.changes.mapPos(mark.from, -1), to: transaction.changes.mapPos(mark.to, 1) })) : value.marks;
        let next = { marks: moved, activeId: value.activeId, hidden: value.hidden, errorLines: transaction.docChanged ? [] : value.errorLines };
        for(const effect of transaction.effects){
            if(effect.is(setActiveMark)) next = { ...next, activeId: effect.value };
            if(effect.is(setHiddenMarks)) next = { ...next, hidden: effect.value };
            if(effect.is(setErrorLines)) next = { ...next, errorLines: effect.value };
        }

        return { ...next, decorations: decorationsOf(transaction.state.doc, next) };
    },
    provide: (field) => EditorView.decorations.from(field, (value) => value.decorations)
});

export const markInit = (doc: Text, spans: Span[], errorLines: number[]) => markField.init(() => {
    const marks = spans.filter((span) => span.from > 0).map((span) => ({
        id: span.id,
        from: doc.line(clamp(doc, span.from)).from,
        to: doc.line(clamp(doc, span.to)).to
    }));
    const state = { marks, activeId: null, hidden: [], errorLines };

    return { ...state, decorations: decorationsOf(doc, state) };
});

export const marksIn = (view: EditorView): Mark[] => view.state.field(markField, false)?.marks ?? [];
