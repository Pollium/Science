export const COMMENT = /(^|[^\\])%.*$/gm;
const DROPPED = /\\(?:label|cite[a-z]*|ref|cref|Cref|eqref|section\*?|subsection\*?)\s*(?:\[[^\]]*\])?\{[^}]*\}/g;
const STYLED = /\\(?:emph|textbf|textit|texttt|mathrm|text)\{([^{}]*)\}/g;
const ESCAPED = /\\([&%$#_{}])/g;

export const plainOf = (latex: string): string => latex
    .replace(COMMENT, '$1')
    .replace(DROPPED, '')
    .replace(STYLED, '$1')
    .replace(ESCAPED, '$1')
    .replace(/~/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const braced = (text: string, open: number): string => {
    let depth = 1;
    let index = open;
    while(index < text.length && depth > 0){
        if(text[index] === '{') depth += 1;
        if(text[index] === '}') depth -= 1;
        index += 1;
    }

    return text.slice(open, index - 1);
};
