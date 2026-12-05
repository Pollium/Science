import * as monaco from 'monaco-editor/editor/editor.api';
import 'monaco-editor/editor/contrib/find/browser/findController';
import 'monaco-editor/editor/contrib/clipboard/browser/clipboard';
import 'monaco-editor/editor/contrib/wordOperations/browser/wordOperations';
import 'monaco-editor/editor/contrib/linesOperations/browser/linesOperations';
import 'monaco-editor/editor/contrib/multicursor/browser/multicursor';
import 'monaco-editor/editor/contrib/comment/browser/comment';
import 'monaco-editor/editor/contrib/cursorUndo/browser/cursorUndo';
import 'monaco-editor/languages/definitions/python/register';
import 'monaco-editor/languages/definitions/markdown/register';
import EditorWorker from 'monaco-editor/editor/editor.worker?worker';

globalThis.MonacoEnvironment = { getWorker: () => new EditorWorker() };

const LIGHT = 'science-light';
const DARK = 'science-dark';

const COMMANDS_WITH_KEYS = 'cite[a-zA-Z]*|[a-zA-Z]+cite[a-zA-Z]*|[cC]?ref|eqref|label|input|include|bibliography|bibliographystyle|includegraphics|graphicspath|usepackage|documentclass|begin|end';

const LATEX: monaco.languages.IMonarchLanguage = {
    tokenizer: {
        root: [
            [/%.*$/, 'comment'],
            [new RegExp(`(\\\\(?:${COMMANDS_WITH_KEYS}))(\\[[^\\]]*\\])(\\{)([^}]*)(\\})`), ['keyword', 'delimiter', 'delimiter', 'type', 'delimiter']],
            [new RegExp(`(\\\\(?:${COMMANDS_WITH_KEYS}))(\\{)([^}]*)(\\})`), ['keyword', 'delimiter', 'type', 'delimiter']],
            [/\\[a-zA-Z@]+\*?/, 'keyword'],
            [/\\[^a-zA-Z]/, 'keyword'],
            [/\$\$/, 'string', '@display'],
            [/\$/, 'string', '@math'],
            [/[{}[\]]/, 'delimiter'],
            [/[^\\%${}[\]]+/, '']
        ],
        math: [
            [/\$/, 'string', '@pop'],
            [/[^$]+/, 'string']
        ],
        display: [
            [/\$\$/, 'string', '@pop'],
            [/[^$]+/, 'string'],
            [/\$/, 'string']
        ]
    }
};

const BIBTEX: monaco.languages.IMonarchLanguage = {
    tokenizer: {
        root: [
            [/%.*$/, 'comment'],
            [/(@[a-zA-Z]+)(\{)([^,\s]*)(,)/, ['keyword', 'delimiter', 'type', 'delimiter']],
            [/[a-zA-Z]+(?=\s*=)/, 'keyword'],
            [/[{}=,"]/, 'delimiter'],
            [/[^@%{}=,"a-zA-Z]+/, ''],
            [/[a-zA-Z]+/, '']
        ]
    }
};

interface Palette{
    background: string;
    foreground: string;
    muted: string;
    faint: string;
    series: string;
    raised: string;
    line: string;
    hover: string;
}

const PALETTES: Record<typeof LIGHT | typeof DARK, Palette> = {
    [LIGHT]: { background: '#ffffff', foreground: '#1c1d1f', muted: '#6b6f76', faint: '#a0a1a8', series: '#2a78d6', raised: '#ffffff', line: '#ebebed', hover: '#00000008' },
    [DARK]: { background: '#0f1011', foreground: '#f7f8f8', muted: '#8a8f98', faint: '#5c6068', series: '#3987e5', raised: '#1a1b1d', line: '#1f2023', hover: '#ffffff08' }
};

const bare = (hex: string): string => hex.slice(1);

const themeOf = (palette: Palette, isDark: boolean): monaco.editor.IStandaloneThemeData => ({
    base: isDark ? 'vs-dark' : 'vs',
    inherit: true,
    rules: [
        { token: '', foreground: bare(palette.foreground) },
        { token: 'keyword', foreground: bare(palette.muted) },
        { token: 'type', foreground: bare(palette.series) },
        { token: 'string', foreground: bare(palette.series) },
        { token: 'comment', foreground: bare(palette.faint), fontStyle: 'italic' },
        { token: 'delimiter', foreground: bare(palette.faint) }
    ],
    colors: {
        'editor.background': palette.background,
        'editor.foreground': palette.foreground,
        'editorGutter.background': palette.background,
        'editorLineNumber.foreground': palette.faint,
        'editorLineNumber.activeForeground': palette.muted,
        'editor.lineHighlightBackground': palette.hover,
        'editor.lineHighlightBorder': '#00000000',
        'editor.selectionBackground': `${palette.series}38`,
        'editor.inactiveSelectionBackground': `${palette.series}1f`,
        'editorCursor.foreground': palette.foreground,
        'editorWidget.background': palette.raised,
        'editorWidget.border': palette.line,
        'focusBorder': '#00000000',
        'scrollbarSlider.background': `${palette.foreground}1a`,
        'scrollbarSlider.hoverBackground': `${palette.foreground}2e`,
        'scrollbarSlider.activeBackground': `${palette.foreground}40`
    }
});

monaco.languages.register({ id: 'latex', extensions: ['.tex', '.sty', '.cls'] });
monaco.languages.setMonarchTokensProvider('latex', LATEX);
monaco.languages.register({ id: 'bibtex', extensions: ['.bib'] });
monaco.languages.setMonarchTokensProvider('bibtex', BIBTEX);
monaco.editor.defineTheme(LIGHT, themeOf(PALETTES[LIGHT], false));
monaco.editor.defineTheme(DARK, themeOf(PALETTES[DARK], true));

const LANGUAGES: Record<string, string> = { tex: 'latex', sty: 'latex', cls: 'latex', bib: 'bibtex', py: 'python', md: 'markdown' };

export const languageOf = (path: string): string => LANGUAGES[path.split('.').at(-1) ?? ''] ?? 'plaintext';

const isDark = (): boolean => document.documentElement.classList.contains('dark');

export const followTheme = (): monaco.IDisposable => {
    const apply = () => monaco.editor.setTheme(isDark() ? DARK : LIGHT);
    apply();
    const observer = new MutationObserver(apply);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return { dispose: () => observer.disconnect() };
};

export const EDITOR_OPTIONS: monaco.editor.IStandaloneEditorConstructionOptions = {
    model: null,
    ariaLabel: 'Source',
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
    fontSize: 13,
    lineHeight: 23,
    disableMonospaceOptimizations: true,
    wordWrap: 'on',
    wrappingStrategy: 'advanced',
    minimap: { enabled: false },
    automaticLayout: true,
    scrollBeyondLastLine: false,
    padding: { top: 20, bottom: 160 },
    lineNumbersMinChars: 3,
    lineDecorationsWidth: 14,
    glyphMargin: false,
    folding: false,
    renderLineHighlight: 'line',
    overviewRulerLanes: 0,
    overviewRulerBorder: false,
    hideCursorInOverviewRuler: true,
    occurrencesHighlight: 'off',
    selectionHighlight: false,
    matchBrackets: 'never',
    renderWhitespace: 'none',
    guides: { indentation: false },
    stickyScroll: { enabled: false },
    quickSuggestions: false,
    suggestOnTriggerCharacters: false,
    wordBasedSuggestions: 'off',
    parameterHints: { enabled: false },
    links: false,
    contextmenu: false,
    unicodeHighlight: { ambiguousCharacters: false, invisibleCharacters: false, nonBasicASCII: false },
    tabSize: 4,
    insertSpaces: true,
    cursorBlinking: 'smooth',
    cursorWidth: 2,
    scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8, useShadows: false }
};

export { monaco };
