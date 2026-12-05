import { ChatFile } from '@science/contracts/chats/domain';

const READABLE = /\.(tex|bib|bbl|sty|cls|bst|txt|md|csv|tsv|json|ya?ml|py|ipynb|m|jl|r|log)$/i;
const MAX_CHARS = 40_000;

export const chatFileOf = async (file: File): Promise<ChatFile> => ({
    name: file.name,
    size: file.size,
    text: READABLE.test(file.name) ? (await file.text()).slice(0, MAX_CHARS) : ''
});

export const chatFilesOf = (files: File[]): Promise<ChatFile[]> => Promise.all(files.map(chatFileOf));
