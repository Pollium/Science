import { HighlightStyle, StreamLanguage, syntaxHighlighting } from '@codemirror/language';
import { stex } from '@codemirror/legacy-modes/mode/stex';
import { EditorView } from '@codemirror/view';
import { tags } from '@lezer/highlight';

const latex = StreamLanguage.define(stex);

const highlight = HighlightStyle.define([
    { tag: tags.tagName, color: 'var(--muted)' },
    { tag: tags.bracket, color: 'var(--faint)' },
    { tag: tags.atom, color: 'var(--series)' },
    { tag: tags.keyword, color: 'var(--series)' },
    { tag: tags.number, color: 'var(--foreground)' },
    { tag: tags.comment, color: 'var(--faint)', fontStyle: 'italic' },
    { tag: tags.invalid, color: 'var(--stop)' }
]);

const theme = EditorView.theme({
    '&': { height: '100%', fontSize: '13px', color: 'var(--foreground)', backgroundColor: 'transparent' },
    '&.cm-focused': { outline: 'none' },
    '.cm-scroller': { fontFamily: 'inherit', lineHeight: '1.75', overflow: 'auto' },
    '.cm-content': { padding: '20px 0 40vh', caretColor: 'var(--foreground)' },
    '.cm-line': { padding: '0 28px 0 12px' },
    '.cm-gutters': { backgroundColor: 'transparent', border: 'none', color: 'var(--faint)', paddingLeft: '8px' },
    '.cm-lineNumbers .cm-gutterElement': { minWidth: '28px', fontVariantNumeric: 'tabular-nums', fontSize: '11.5px' },
    '.cm-activeLine': { backgroundColor: 'var(--hover)' },
    '.cm-activeLineGutter': { backgroundColor: 'transparent', color: 'var(--muted)' },
    '.cm-cursor': { borderLeftColor: 'var(--foreground)', borderLeftWidth: '1.5px' },
    '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground': { backgroundColor: 'color-mix(in oklab, var(--series) 22%, transparent)' },
    '.cm-remark': { backgroundColor: 'color-mix(in oklab, var(--wait) 16%, transparent)', padding: '3px 0', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone', cursor: 'pointer', transition: 'background-color 160ms' },
    '.cm-remark-active': { backgroundColor: 'color-mix(in oklab, var(--wait) 34%, transparent)' },
    '.cm-error-line': { backgroundColor: 'color-mix(in oklab, var(--stop) 9%, transparent)' }
});

export const latexSetup = [latex, syntaxHighlighting(highlight), theme, EditorView.lineWrapping];
