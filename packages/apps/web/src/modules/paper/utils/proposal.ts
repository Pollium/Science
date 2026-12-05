import { diffWords, Piece } from '@/modules/paper/utils/diff';
import { EditorState, Prec, StateEffect, StateField } from '@codemirror/state';
import { Decoration, DecorationSet, EditorView, WidgetType, keymap } from '@codemirror/view';

export type ProposalStatus = 'writing' | 'ready';

export interface Proposal{
    from: number;
    to: number;
    text: string;
    status: ProposalStatus;
}

export interface Target{
    from: number;
    to: number;
    fromLine: number;
    toLine: number;
}

interface Revision{
    text: string;
    status: ProposalStatus;
}

interface Flash{
    from: number;
    to: number;
}

const FLASH_MS = 1_600;
const PILL = 'flex h-7 items-center rounded-full px-3 text-[12px] transition-colors';

export const setProposal = StateEffect.define<Proposal | null>();
export const reviseProposal = StateEffect.define<Revision>();
const setFlash = StateEffect.define<Flash | null>();

export const proposalField = StateField.define<Proposal | null>({
    create: () => null,
    update: (value, transaction) => {
        let next = value === null || !transaction.docChanged ? value : { ...value, from: transaction.changes.mapPos(value.from, -1), to: transaction.changes.mapPos(value.to, 1) };
        for(const effect of transaction.effects){
            if(effect.is(setProposal)) next = effect.value;
            if(effect.is(reviseProposal) && next !== null) next = { ...next, ...effect.value };
        }

        return next;
    }
});

const flashField = StateField.define<Flash | null>({
    create: () => null,
    update: (value, transaction) => {
        let next = value === null || !transaction.docChanged ? value : { from: transaction.changes.mapPos(value.from, -1), to: transaction.changes.mapPos(value.to, 1) };
        for(const effect of transaction.effects){
            if(effect.is(setFlash)) next = effect.value;
        }

        return next;
    }
});

export const acceptProposal = (view: EditorView): boolean => {
    const proposal = view.state.field(proposalField, false);
    if(proposal === null || proposal === undefined || proposal.status !== 'ready') return false;
    view.dispatch({
        changes: { from: proposal.from, to: proposal.to, insert: proposal.text },
        effects: [setProposal.of(null), setFlash.of({ from: proposal.from, to: proposal.from + proposal.text.length })],
        userEvent: 'input.writer'
    });
    window.setTimeout(() => view.dispatch({ effects: setFlash.of(null) }), FLASH_MS);

    return true;
};

export const discardProposal = (view: EditorView): boolean => {
    const proposal = view.state.field(proposalField, false);
    if(proposal === null || proposal === undefined) return false;
    view.dispatch({ effects: setProposal.of(null) });

    return true;
};

const button = (label: string, className: string, onPress: () => void): HTMLButtonElement => {
    const node = document.createElement('button');
    node.type = 'button';
    node.textContent = label;
    node.className = className;
    node.addEventListener('mousedown', (event) => event.preventDefault());
    node.addEventListener('click', onPress);

    return node;
};

class ProposalWidget extends WidgetType{
    readonly #pieces: Piece[];
    readonly #status: ProposalStatus;
    readonly #key: string;

    constructor(pieces: Piece[], status: ProposalStatus){
        super();
        this.#pieces = pieces;
        this.#status = status;
        this.#key = `${status}:${pieces.map((piece) => `${piece.isChanged ? '+' : ''}${piece.text}`).join('')}`;
    }

    get key(): string{
        return this.#key;
    }

    eq(other: ProposalWidget): boolean{
        return other.key === this.#key;
    }

    toDOM(view: EditorView): HTMLElement{
        const root = document.createElement('div');
        root.className = 'cm-proposal';
        const text = document.createElement('div');
        text.className = 'cm-proposal-text';
        for(const piece of this.#pieces){
            if(!piece.isChanged){
                text.append(piece.text);
                continue;
            }
            const inserted = document.createElement('ins');
            inserted.textContent = piece.text;
            text.append(inserted);
        }
        const bar = document.createElement('div');
        bar.className = 'cm-proposal-bar';
        if(this.#status === 'writing'){
            const status = document.createElement('span');
            status.className = 'text-shimmer text-[12px]';
            status.setAttribute('role', 'status');
            status.textContent = 'Writing';
            bar.append(status);
        }else{
            bar.append(
                button('Accept', `${PILL} bg-foreground font-medium text-panel hover:opacity-90`, () => acceptProposal(view)),
                button('Discard', `${PILL} text-muted hover:bg-foreground/10 hover:text-foreground`, () => discardProposal(view))
            );
            const hint = document.createElement('span');
            hint.className = 'ms-1 text-[11.5px] text-faint';
            hint.textContent = '⌘↵ to accept, Esc to discard';
            bar.append(hint);
        }
        root.append(text, bar);

        return root;
    }

    ignoreEvent(): boolean{
        return true;
    }
}

const decorationsOf = (state: EditorState): DecorationSet => {
    const proposal = state.field(proposalField);
    const flash = state.field(flashField);
    const ranges = [];
    if(flash !== null && flash.from < flash.to) ranges.push(Decoration.mark({ class: 'cm-diff-applied' }).range(flash.from, flash.to));
    if(proposal !== null){
        const first = state.doc.lineAt(proposal.from).number;
        const last = state.doc.lineAt(proposal.to).number;
        const before = state.sliceDoc(proposal.from, proposal.to);
        const isReady = proposal.status === 'ready';
        for(let line = first; line <= last; line++) ranges.push(Decoration.line({ class: isReady ? 'cm-diff-old' : 'cm-diff-target' }).range(state.doc.line(line).from));
        const diff = isReady ? diffWords(before, proposal.text) : { removed: [], added: [{ text: proposal.text, isChanged: false }] };
        let offset = proposal.from;
        for(const piece of diff.removed){
            if(piece.isChanged && piece.text.trim() !== '') ranges.push(Decoration.mark({ class: 'cm-diff-del' }).range(offset, offset + piece.text.length));
            offset += piece.text.length;
        }
        ranges.push(Decoration.widget({ widget: new ProposalWidget(diff.added, proposal.status), block: true, side: 1 }).range(state.doc.line(last).to));
    }

    return Decoration.set(ranges, true);
};

export const proposalSetup = [
    proposalField,
    flashField,
    EditorView.decorations.compute([proposalField, flashField], decorationsOf),
    Prec.highest(keymap.of([
        { key: 'Mod-Enter', run: acceptProposal },
        { key: 'Escape', run: discardProposal }
    ]))
];

export const proposalIn = (view: EditorView): Proposal | null => view.state.field(proposalField, false) ?? null;

export const targetOf = (state: EditorState): Target | null => {
    const { doc } = state;
    const { from, to } = state.selection.main;
    let first = doc.lineAt(from).number;
    let last = doc.lineAt(to).number;
    const isBlank = (line: number): boolean => doc.line(line).text.trim() === '';
    if(from === to){
        if(isBlank(first)) return null;
        while(first > 1 && !isBlank(first - 1)) first--;
        while(last < doc.lines && !isBlank(last + 1)) last++;
    }else if(last > first && to === doc.line(last).from){
        last--;
    }

    return { from: doc.line(first).from, to: doc.line(last).to, fromLine: first, toLine: last };
};
