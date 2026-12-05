import { diffWords, Piece } from '@/modules/paper/utils/diff';
import { monaco } from '@/modules/paper/utils/monaco';

export type ProposalStatus = 'writing' | 'ready';

export interface Target{
    range: monaco.Range;
    fromLine: number;
    toLine: number;
}

const FLASH_MS = 1_600;
const BOTTOM_PADDING = 160;
const COMPOSER_CLEARANCE = 150;
const PILL = 'flex h-7 items-center rounded-full px-3 text-[12px] transition-colors';
const TRACK = { stickiness: monaco.editor.TrackedRangeStickiness.AlwaysGrowsWhenTypingAtEdges };

const button = (label: string, className: string, onPress: () => void): HTMLButtonElement => {
    const node = document.createElement('button');
    node.type = 'button';
    node.textContent = label;
    node.className = className;
    node.addEventListener('mousedown', (event) => event.preventDefault());
    node.addEventListener('click', onPress);

    return node;
};

const textOf = (pieces: Piece[]): HTMLElement => {
    const text = document.createElement('div');
    text.className = 'paper-proposal-text';
    for(const piece of pieces){
        if(!piece.isChanged){
            text.append(piece.text);
            continue;
        }
        const inserted = document.createElement('ins');
        inserted.textContent = piece.text;
        text.append(inserted);
    }

    return text;
};

export class Proposal{
    readonly #editor: monaco.editor.ICodeEditor;
    readonly #model: monaco.editor.ITextModel;
    readonly #onChange: (status: ProposalStatus | null) => void;
    readonly #node = document.createElement('div');
    readonly #zone: monaco.editor.IViewZone;
    #tracker: string;
    #painted: string[] = [];
    #zoneId: string | null = null;
    #text = '';
    #status: ProposalStatus = 'writing';
    #isDone = false;
    #layout: monaco.IDisposable;

    constructor(editor: monaco.editor.ICodeEditor, model: monaco.editor.ITextModel, range: monaco.IRange, onChange: (status: ProposalStatus | null) => void){
        this.#editor = editor;
        this.#model = model;
        this.#onChange = onChange;
        [this.#tracker] = model.deltaDecorations([], [{ range, options: TRACK }]);
        this.#node.className = 'paper-proposal-zone';
        this.#zone = { afterLineNumber: range.endLineNumber, heightInPx: 0, domNode: this.#node, suppressMouseDown: true };
        this.#layout = editor.onDidLayoutChange(() => this.#measure());
        this.#paint();
    }

    get status(): ProposalStatus{
        return this.#status;
    }

    revise(text: string, status: ProposalStatus): void{
        if(this.#isDone) return;
        this.#text = text;
        this.#status = status;
        this.#paint();
        this.#onChange(status);
    }

    reveal(): void{
        const range = this.#model.getDecorationRange(this.#tracker);
        if(range === null) return;
        const isLast = range.endLineNumber >= this.#model.getLineCount();
        const bottom = isLast ? this.#editor.getContentHeight() - BOTTOM_PADDING : this.#editor.getTopForLineNumber(range.endLineNumber + 1);
        const room = this.#editor.getLayoutInfo().height - COMPOSER_CLEARANCE;
        const scrollTop = this.#editor.getScrollTop();
        if(bottom - scrollTop > room) this.#editor.setScrollTop(bottom - room, monaco.editor.ScrollType.Smooth);
    }

    accept(): boolean{
        const range = this.#model.getDecorationRange(this.#tracker);
        if(this.#isDone || this.#status !== 'ready' || range === null) return false;
        const start = range.getStartPosition();
        this.#editor.pushUndoStop();
        this.#editor.executeEdits('writer', [{ range, text: this.#text }]);
        this.#editor.pushUndoStop();
        const end = this.#model.getPositionAt(this.#model.getOffsetAt(start) + this.#text.length);
        const model = this.#model;
        const flash = model.deltaDecorations([], [{ range: monaco.Range.fromPositions(start, end), options: { inlineClassName: 'paper-diff-applied' } }]);
        window.setTimeout(() => {
            if(!model.isDisposed()) model.deltaDecorations(flash, []);
        }, FLASH_MS);
        this.dispose();

        return true;
    }

    dispose(): void{
        if(this.#isDone) return;
        this.#isDone = true;
        this.#layout.dispose();
        if(!this.#model.isDisposed()) this.#model.deltaDecorations([...this.#painted, this.#tracker], []);
        this.#editor.changeViewZones((accessor) => {
            if(this.#zoneId !== null) accessor.removeZone(this.#zoneId);
        });
        this.#onChange(null);
    }

    #paint(): void{
        const range = this.#model.getDecorationRange(this.#tracker);
        if(range === null){
            this.dispose();
            return;
        }
        const isReady = this.#status === 'ready';
        const before = this.#model.getValueInRange(range);
        const diff = isReady ? diffWords(before, this.#text) : { removed: [], added: [{ text: this.#text, isChanged: false }] };
        const startOffset = this.#model.getOffsetAt(range.getStartPosition());
        const runs: [number, number][] = [];
        let offset = startOffset;
        for(const piece of diff.removed){
            const end = offset + piece.text.length;
            const previous = runs.at(-1);
            if(piece.isChanged && previous !== undefined && previous[1] === offset) previous[1] = end;
            else if(piece.isChanged && piece.text.trim() !== '') runs.push([offset, end]);
            offset = end;
        }
        const removed = runs.map(([from, to]) => ({ range: monaco.Range.fromPositions(this.#model.getPositionAt(from), this.#model.getPositionAt(to)), options: { inlineClassName: 'paper-diff-del' } }));
        this.#painted = this.#model.deltaDecorations(this.#painted, [
            { range: new monaco.Range(range.startLineNumber, 1, range.endLineNumber, 1), options: { isWholeLine: true, className: isReady ? 'paper-diff-old' : 'paper-diff-target' } },
            { range, options: { inlineClassName: 'paper-diff-quiet' } },
            ...removed
        ]);
        this.#render(diff.added);
        this.#zone.afterLineNumber = range.endLineNumber;
        this.#measure();
    }

    #render(pieces: Piece[]): void{
        const box = document.createElement('div');
        box.className = 'paper-proposal';
        const bar = document.createElement('div');
        bar.className = 'paper-proposal-bar';
        if(this.#status === 'writing'){
            const status = document.createElement('span');
            status.className = 'text-shimmer text-[12px]';
            status.setAttribute('role', 'status');
            status.textContent = 'Writing';
            bar.append(status);
        }else{
            const hint = document.createElement('span');
            hint.className = 'ms-1 text-[11.5px] text-faint';
            hint.textContent = '⌘↵ to accept, Esc to discard';
            bar.append(
                button('Accept', `${PILL} bg-foreground font-medium text-panel hover:opacity-90`, () => this.accept()),
                button('Discard', `${PILL} text-muted hover:bg-foreground/10 hover:text-foreground`, () => this.dispose()),
                hint
            );
        }
        box.append(textOf(pieces), bar);
        this.#node.replaceChildren(box);
    }

    #measure(): void{
        const host = this.#editor.getDomNode();
        if(host === null || this.#isDone) return;
        const layout = this.#editor.getLayoutInfo();
        const probe = this.#node.cloneNode(true);
        if(!(probe instanceof HTMLElement)) return;
        probe.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;width:${layout.contentWidth - layout.verticalScrollbarWidth}px`;
        host.append(probe);
        const height = Math.ceil(probe.getBoundingClientRect().height);
        probe.remove();
        this.#zone.heightInPx = height;
        this.#editor.changeViewZones((accessor) => {
            if(this.#zoneId === null) this.#zoneId = accessor.addZone(this.#zone);
            else accessor.layoutZone(this.#zoneId);
        });
    }
}

export const targetOf = (model: monaco.editor.ITextModel, selection: monaco.Selection | null): Target | null => {
    if(selection === null) return null;
    let first = selection.startLineNumber;
    let last = selection.endLineNumber;
    const isBlank = (line: number): boolean => model.getLineContent(line).trim() === '';
    if(selection.isEmpty()){
        if(isBlank(first)) return null;
        while(first > 1 && !isBlank(first - 1)) first--;
        while(last < model.getLineCount() && !isBlank(last + 1)) last++;
    }else if(last > first && selection.endColumn === 1){
        last--;
    }

    return { range: new monaco.Range(first, 1, last, model.getLineMaxColumn(last)), fromLine: first, toLine: last };
};
