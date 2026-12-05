import { figuresOf } from '@/modules/fleet/services/figures';
import { COMMENT, braced, plainOf } from '@/modules/fleet/services/tex';
import { NewDraft } from '@/modules/papers/services/drafts';
import { DraftSection } from '@science/contracts/papers/domain';
import { inflateSync } from 'node:zlib';

export interface PaperSources{
    main: string;
    sections: Map<string, string>;
    folder: string;
    files: Set<string>;
    pdf: Uint8Array | null;
}

const ABSTRACT = 'abstract';
const TITLE = /\\(?:icml)?title(?:\[[^\]]*\])?\{/;
const INPUT = /\\input\{sections\/([^}]+)\}/g;
const HEADING = /\\section\*?\{([^}]*)\}/;
const PARAGRAPH_BREAK = /\n\s*\n/;
const OBJECT_STREAM = /<<[^>]*\/Type\s*\/ObjStm[^>]*>>\s*stream\r?\n/g;
const END_STREAM = 'endstream';
const PAGE = /\/Type\s*\/Page(?![a-zA-Z])/g;
const WORD = /\S+/g;

const titleOf = (main: string): string => {
    const found = TITLE.exec(main);

    return found === null ? '' : plainOf(braced(main, found.index + found[0].length));
};

const sectionOf = (name: string, latex: string): DraftSection => {
    const heading = HEADING.exec(latex)?.[1] ?? name;
    const blocks = latex.replace(COMMENT, '$1').split(PARAGRAPH_BREAK).map(plainOf).filter((block) => block !== '');

    return { heading, paragraphs: blocks.map((text, index) => ({ id: `${name}-${index + 1}`, text })) };
};

const pagesOf = (pdf: Uint8Array): number => {
    const raw = Buffer.from(pdf);
    const text = raw.toString('latin1');
    const streams = [...text.matchAll(OBJECT_STREAM)].map((match) => {
        const start = match.index + match[0].length;

        return inflateSync(raw.subarray(start, text.indexOf(END_STREAM, start))).toString('latin1');
    });

    return [text, ...streams].reduce((count, part) => count + (part.match(PAGE)?.length ?? 0), 0);
};

const wordsOf = (texts: string[]): number => texts.reduce((count, text) => count + (text.match(WORD)?.length ?? 0), 0);

export const sectionNamesOf = (main: string): string[] => [...main.matchAll(INPUT)].map(([, name]) => name);

const documentOf = (main: string, sections: Map<string, string>): string => main
    .replace(COMMENT, '$1')
    .replace(INPUT, (_, name: string) => (sections.get(name) ?? '').replace(COMMENT, '$1'));

export const draftOf = ({ main, sections, folder, files, pdf }: PaperSources): NewDraft => {
    const abstract = plainOf(sections.get(ABSTRACT) ?? '');
    const body = sectionNamesOf(main).filter((name) => name !== ABSTRACT).map((name) => sectionOf(name, sections.get(name) ?? ''));

    return {
        title: titleOf(main),
        authors: '',
        abstract,
        sections: body,
        figures: figuresOf(documentOf(main, sections), folder, files),
        words: wordsOf([abstract, ...body.flatMap((section) => section.paragraphs.map((paragraph) => paragraph.text))]),
        pages: pdf === null ? 0 : pagesOf(pdf)
    };
};
