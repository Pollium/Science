import { braced, plainOf } from '@/modules/fleet/services/tex';
import { DraftFigure } from '@science/contracts/papers/domain';
import { posix } from 'node:path';

const FIGURE = /\\begin\{(figure\*?)\}([\s\S]*?)\\end\{\1\}/g;
const GRAPHIC = /\\includegraphics\*?\s*(?:\[[^\]]*\]\s*)*\{([^}]*)\}/;
const CAPTION = /\\caption\s*(?:\[[^\]]*\]\s*)?\{/g;
const LABEL = /\\label\s*\{([^}]*)\}/g;
const GRAPHICS_PATH = /\\graphicspath\s*\{((?:\s*\{[^}]*\})*)\s*\}/g;
const GRAPHICS_FOLDER = /\{([^}]*)\}/g;
const EXTENSIONS = ['.pdf', '.png', '.jpg', '.mps', '.jpeg', '.jbig2', '.jb2', '.PDF', '.PNG', '.JPG', '.JPEG', '.JBIG2', '.JB2', '.eps'];
const KNOWN_EXTENSIONS = new Set(EXTENSIONS);
const FIGURE_NAME = 'Figure';

const foldersOf = (document: string, folder: string): string[] => {
    const declared = [...document.matchAll(GRAPHICS_PATH)].at(-1)?.[1] ?? '';
    const listed = [...declared.matchAll(GRAPHICS_FOLDER)].map(([, entry]) => entry.trim()).filter((entry) => entry !== '' && !posix.isAbsolute(entry));

    return [folder, ...listed.map((entry) => posix.join(folder, entry))];
};

const suffixesOf = (name: string): string[] => KNOWN_EXTENSIONS.has(posix.extname(name)) ? ['', ...EXTENSIONS] : EXTENSIONS;

const graphicOf = (body: string, folders: string[], files: Set<string>): string | null => {
    const name = GRAPHIC.exec(body)?.[1].trim() ?? '';
    if(name === '') return null;
    const candidates = suffixesOf(name).flatMap((suffix) => folders.map((folder) => posix.join(folder, `${name}${suffix}`)));

    return candidates.find((candidate) => files.has(candidate)) ?? null;
};

const captionOf = (body: string): string => {
    const found = [...body.matchAll(CAPTION)].at(-1);

    return found === undefined ? '' : plainOf(braced(body, found.index + found[0].length));
};

const labelOf = (body: string): string | null => [...body.matchAll(LABEL)].at(-1)?.[1].trim() ?? null;

export const figuresOf = (document: string, folder: string, files: Set<string>): DraftFigure[] => {
    const folders = foldersOf(document, folder);

    return [...document.matchAll(FIGURE)].flatMap((found, index) => {
        const body = found[2];
        const path = graphicOf(body, folders, files);
        if(path === null) return [];
        const number = index + 1;

        return [{ id: labelOf(body) ?? `figure-${number}`, label: `${FIGURE_NAME} ${number}`, caption: captionOf(body), path }];
    });
};
