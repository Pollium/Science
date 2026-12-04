const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
const WEEK_DAYS = 7;

export const ago = (minutes: number): string => new Date(Date.now() - minutes * MINUTE_MS).toISOString();

export const daysAgo = (days: number): string => new Date(Date.now() - days * DAY_MS).toISOString().slice(0, 10);

export const weekdayIndex = (): number => (new Date().getDay() + WEEK_DAYS - 1) % WEEK_DAYS;
