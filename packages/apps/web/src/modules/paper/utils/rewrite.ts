const SENTENCE_BREAK = /(?<=[.!?])\s+(?=[A-Z])/;
const SPECIAL = /([%&#])/g;

export const latexOf = (text: string): string => text.replace(SPECIAL, '\\$1').split(SENTENCE_BREAK).join('\n');
