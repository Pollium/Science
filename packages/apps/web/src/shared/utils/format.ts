const MINUTE_MS = 60_000;
const HOUR_MINUTES = 60;
const DAY_HOURS = 24;
const WEEK_DAYS = 7;
const THOUSAND = 1_000;
const MILLION = 1_000_000;

const relativeFormat = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
const dayFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });
const usdFormat = new Intl.NumberFormat('en', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const countFormat = new Intl.NumberFormat('en');
const hoursFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 1 });

export const relative = (iso: string): string => {
    const minutes = Math.round((Date.parse(iso) - Date.now()) / MINUTE_MS);
    if(Math.abs(minutes) < 1) return 'just now';
    if(Math.abs(minutes) < HOUR_MINUTES) return relativeFormat.format(minutes, 'minute');

    const hours = Math.round(minutes / HOUR_MINUTES);
    if(Math.abs(hours) < DAY_HOURS) return relativeFormat.format(hours, 'hour');

    const days = Math.round(hours / DAY_HOURS);
    if(Math.abs(days) < WEEK_DAYS) return relativeFormat.format(days, 'day');

    return dayFormat.format(new Date(iso));
};

const minutesBetween = (from: number, to: number): number => Math.max(0, Math.round((to - from) / MINUTE_MS));

const daysIn = (minutes: number): number => Math.round(Math.round(minutes / HOUR_MINUTES) / DAY_HOURS);

const spanOf = (minutes: number): string => {
    if(minutes < HOUR_MINUTES) return `${minutes}m`;
    const hours = Math.round(minutes / HOUR_MINUTES);

    return hours < DAY_HOURS ? `${hours}h` : `${daysIn(minutes)}d`;
};

export const elapsed = (iso: string): string => {
    const minutes = minutesBetween(Date.parse(iso), Date.now());
    if(minutes < 1) return 'now';

    return daysIn(minutes) < WEEK_DAYS ? spanOf(minutes) : dayFormat.format(new Date(iso));
};

export const lasted = (from: string, to: string): string => {
    const minutes = minutesBetween(Date.parse(from), Date.parse(to));

    return minutes < 1 ? '<1m' : spanOf(minutes);
};

export const shortDay = (iso: string): string => dayFormat.format(new Date(iso));

export const clock = (iso: string): string => new Date(iso).toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' });

export const compact = (value: number): string => {
    if(value >= MILLION) return `${(value / MILLION).toFixed(1)}M`;
    if(value >= THOUSAND) return `${Math.round(value / THOUSAND)}k`;

    return String(value);
};

export const usd = (value: number): string => usdFormat.format(value);

export const count = (value: number): string => countFormat.format(value);

export const hours = (value: number): string => hoursFormat.format(value);

export const plural = (value: number, one: string, many: string): string => `${count(value)} ${value === 1 ? one : many}`;
