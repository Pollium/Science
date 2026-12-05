const MINUTE_MS = 60_000;

export const agoFrom = (now: Date, minutes: number): Date => new Date(now.getTime() - minutes * MINUTE_MS);
