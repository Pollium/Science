import { IdeaFile } from '@science/contracts/ideas/domain';

const READABLE = /\.(tex|bib|bbl|sty|cls|bst|txt|md|csv|tsv|json|ya?ml|py|ipynb|m|jl|r|log)$/i;
const MAX_CHARS = 40_000;

export const ideaFileOf = async (file: File): Promise<IdeaFile> => ({
    name: file.name,
    size: file.size,
    text: READABLE.test(file.name) ? (await file.text()).slice(0, MAX_CHARS) : ''
});

export const ideaFilesOf = (files: File[]): Promise<IdeaFile[]> => Promise.all(files.map(ideaFileOf));
