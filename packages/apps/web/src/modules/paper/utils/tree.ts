export const nameOf = (path: string): string => path.split('/').at(-1) ?? path;

export const foldersOf = (path: string): string[] => path.split('/').slice(0, -1).map((_, index, parts) => parts.slice(0, index + 1).join('/'));
