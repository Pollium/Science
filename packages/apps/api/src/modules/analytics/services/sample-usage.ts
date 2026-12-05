import UsageEvent from '@/modules/analytics/models/UsageEvent';
import { UsageMetric } from '@science/contracts/analytics/domain';

interface History{
    metric: UsageMetric;
    day: number;
    dayChange: number;
    week: number;
    weekChange: number;
    seed: number;
    spikiness: number;
    isWhole: boolean;
    isGateway: boolean;
}

const HISTORY: History[] = [
    { metric: 'spend', day: 96.3, dayChange: 12.4, week: 433.9, weekChange: 19.2, seed: 11, spikiness: 2.4, isWhole: false, isGateway: true },
    { metric: 'requests', day: 18_420, dayChange: 12.4, week: 82_995, weekChange: 19.2, seed: 11, spikiness: 2.4, isWhole: true, isGateway: true },
    { metric: 'messages', day: 2_418, dayChange: 15.5, week: 13_906, weekChange: 8.1, seed: 23, spikiness: 1.8, isWhole: true, isGateway: false },
    { metric: 'tokens', day: 18_400_000, dayChange: 9.8, week: 84_200_000, weekChange: -4.2, seed: 37, spikiness: 2.1, isWhole: true, isGateway: true },
    { metric: 'compute', day: 61, dayChange: 22.6, week: 208, weekChange: 31, seed: 41, spikiness: 1.2, isWhole: false, isGateway: false },
    { metric: 'objections', day: 9, dayChange: -41.3, week: 41, weekChange: 6.5, seed: 53, spikiness: 3.2, isWhole: true, isGateway: false }
];

const WEEK_DAYS = 7;
const DAY_MINUTES = 1_440;
const HOUR_MINUTES = 60;
const MINUTE_MS = 60_000;
const FINE_DAYS = 2;
const FINE_MINUTES = 30;
const COARSE_MINUTES = 240;
const HALF = 0.5;
const PERCENT = 100;
const UINT = 4_294_967_296;
const RHYTHM = 0.45;
const FLOOR = 0.4;
const SPIKE_CHANCE = 0.08;

const randomOf = (seed: number): (() => number) => {
    let state = seed;

    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
        mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;

        return ((mixed ^ (mixed >>> 14)) >>> 0) / UINT;
    };
};

const dayTotals = (history: History): number[] => {
    const yesterday = history.day / (1 + history.dayChange / PERCENT);
    const rest = (history.week - history.day - yesterday) / (WEEK_DAYS - FINE_DAYS);
    const lastWeek = history.week / (1 + history.weekChange / PERCENT) / WEEK_DAYS;

    return [history.day, yesterday, ...Array.from({ length: WEEK_DAYS - FINE_DAYS }, () => rest), ...Array.from({ length: WEEK_DAYS }, () => lastWeek)];
};

const slotsOf = (day: number, now: Date): Date[] => {
    const minutes = day < FINE_DAYS ? FINE_MINUTES : COARSE_MINUTES;

    return Array.from({ length: DAY_MINUTES / minutes }, (_, slot) => new Date(now.getTime() - (day * DAY_MINUTES + (slot + HALF) * minutes) * MINUTE_MS));
};

const weightOf = (at: Date, random: () => number, spikiness: number): number => {
    const minuteOfDay = at.getUTCHours() * HOUR_MINUTES + at.getUTCMinutes();
    const rhythm = 1 + RHYTHM * Math.sin(minuteOfDay / DAY_MINUTES * 2 * Math.PI - Math.PI / 2);

    return rhythm * (FLOOR + random()) * (random() < SPIKE_CHANCE ? spikiness : 1);
};

const spread = (total: number, weights: number[], isWhole: boolean): number[] => {
    const sum = weights.reduce((left, right) => left + right, 0);
    let running = 0;

    return weights.map((weight) => {
        const before = running;
        running += total * weight / sum;

        return isWhole ? Math.round(running) - Math.round(before) : running - before;
    });
};

export const sampleUsage = (labId: string, gatewayId: string, now: Date): UsageEvent[] => HISTORY.flatMap((history) => {
    const random = randomOf(history.seed);

    return dayTotals(history).flatMap((total, day) => {
        const slots = slotsOf(day, now);
        const amounts = spread(total, slots.map((at) => weightOf(at, random, history.spikiness)), history.isWhole);

        return slots.flatMap((at, index) => amounts[index] === 0 ? [] : [UsageEvent.create({ labId, metric: history.metric, amount: amounts[index], pipelineId: null, gatewayId: history.isGateway ? gatewayId : null, at })]);
    });
});
