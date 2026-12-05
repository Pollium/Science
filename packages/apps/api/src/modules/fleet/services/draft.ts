import { NewDraft } from '@/modules/papers/services/drafts';
import { DraftSection } from '@science/contracts/papers/domain';
import { inflateSync } from 'node:zlib';

export interface PaperSources{
    main: string;
    sections: Map<string, string>;
    pdf: Uint8Array | null;
}

const ABSTRACT = 'abstract';
const TITLE = /\\(?:icml)?title(?:\[[^\]]*\])?\{/;
const INPUT = /\\input\{sections\/([^}]+)\}/g;
const HEADING = /\\section\*?\{([^}]*)\}/;
const DROPPED = /\\(?:label|cite[a-z]*|ref|cref|Cref|eqref|section\*?|subsection\*?)\s*(?:\[[^\]]*\])?\{[^}]*\}/g;
const STYLED = /\\(?:emph|textbf|textit|texttt|mathrm|text)\{([^{}]*)\}/g;
export const COMMENT = /(^|[^\\])%.*$/gm;
const ESCAPED = /\\([&%$#_{}])/g;
const PARAGRAPH_BREAK = /\n\s*\n/;
const OBJECT_STREAM = /<<[^>]*\/Type\s*\/ObjStm[^>]*>>\s*stream\r?\n/g;
const END_STREAM = 'endstream';
const PAGE = /\/Type\s*\/Page(?![a-zA-Z])/g;
const WORD = /\S+/g;

const plainOf = (latex: string): string => latex
    .replace(COMMENT, '$1')
    .replace(DROPPED, '')
    .replace(STYLED, '$1')
    .replace(ESCAPED, '$1')
    .replace(/~/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const braced = (text: string, open: number): string => {
    let depth = 1;
    let index = open;
    while(index < text.length && depth > 0){
        if(text[index] === '{') depth += 1;
        if(text[index] === '}') depth -= 1;
        index += 1;
    }

    return text.slice(open, index - 1);
};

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

export const draftOf = ({ main, sections, pdf }: PaperSources): NewDraft => {
    const abstract = plainOf(sections.get(ABSTRACT) ?? '');
    const body = sectionNamesOf(main).filter((name) => name !== ABSTRACT).map((name) => sectionOf(name, sections.get(name) ?? ''));

    return {
        title: titleOf(main),
        authors: '',
        abstract,
        sections: body,
        figures: [],
        words: wordsOf([abstract, ...body.flatMap((section) => section.paragraphs.map((paragraph) => paragraph.text))]),
        pages: pdf === null ? 0 : pagesOf(pdf)
    };
};
