const MINUTE_MS = 60_000;

export const ago = (minutes: number): string => new Date(Date.now() - minutes * MINUTE_MS).toISOString();
