export type FileKind = 'text' | 'figure';

const TEXT = new Set(['', '.tex', '.bib', '.bbl', '.cls', '.sty', '.bst', '.bbx', '.cbx', '.def', '.cfg', '.clo', '.tikz', '.pgf', '.dat', '.py', '.md', '.csv', '.tsv', '.json', '.txt', '.mplstyle']);
const FIGURES = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.eps']);
const SKIPPED = new Set(['build', 'node_modules', '__pycache__', '__MACOSX']);
const HIDDEN = '.';

export const extensionOf = (path: string): string => {
    const name = path.slice(path.lastIndexOf('/') + 1);
    const dot = name.lastIndexOf('.');

    return dot <= 0 ? '' : name.slice(dot).toLowerCase();
};

export const kindOf = (path: string): FileKind | null => {
    const extension = extensionOf(path);
    if(TEXT.has(extension)) return 'text';

    return FIGURES.has(extension) ? 'figure' : null;
};

export const isListed = (name: string): boolean => !name.startsWith(HIDDEN) && !SKIPPED.has(name);
