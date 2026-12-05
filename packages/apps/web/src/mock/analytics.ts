import { AnalyticsRange, Better, Metric, MetricUnit } from '@science/contracts/analytics/domain';

interface Spec{
    id: string;
    label: string;
    unit: MetricUnit;
    better: Better;
    seed: number;
    spikiness: number;
    totals: Record<AnalyticsRange, number>;
    changes: Record<AnalyticsRange, number | null>;
}

const BUCKETS: Record<AnalyticsRange, number> = { '24h': 48, '7d': 42 };
const BUCKET_MINUTES: Record<AnalyticsRange, number> = { '24h': 30, '7d': 240 };
const DAY_MINUTES = 1_440;
const UINT = 4_294_967_296;
const RHYTHM = 0.45;
const SPIKE_CHANCE = 0.08;

const SPECS: Spec[] = [
    { id: 'spend', label: 'Inference spend', unit: 'usd', better: 'down', seed: 11, spikiness: 2.4, totals: { '24h': 96.3, '7d': 433.9 }, changes: { '24h': 12.4, '7d': 19.2 } },
    { id: 'messages', label: 'Agent messages', unit: 'count', better: 'up', seed: 23, spikiness: 1.8, totals: { '24h': 2_418, '7d': 13_906 }, changes: { '24h': 15.5, '7d': 8.1 } },
    { id: 'tokens', label: 'Tokens', unit: 'tokens', better: 'down', seed: 37, spikiness: 2.1, totals: { '24h': 18_400_000, '7d': 84_200_000 }, changes: { '24h': 9.8, '7d': -4.2 } },
    { id: 'compute', label: 'Compute hours', unit: 'hours', better: 'either', seed: 41, spikiness: 1.2, totals: { '24h': 61, '7d': 208 }, changes: { '24h': 22.6, '7d': 31 } },
    { id: 'objections', label: 'Objections raised', unit: 'count', better: 'either', seed: 53, spikiness: 3.2, totals: { '24h': 9, '7d': 41 }, changes: { '24h': -41.3, '7d': 6.5 } },
    { id: 'exported', label: 'Papers exported', unit: 'count', better: 'up', seed: 67, spikiness: 1, totals: { '24h': 0, '7d': 0 }, changes: { '24h': null, '7d': null } }
];

const randomOf = (seed: number): (() => number) => {
    let state = seed;

    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
        mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;

        return ((mixed ^ (mixed >>> 14)) >>> 0) / UINT;
    };
};

const pointsOf = (spec: Spec, range: AnalyticsRange): number[] => {
    const total = spec.totals[range];
    if(total === 0) return Array.from({ length: BUCKETS[range] }, () => 0);
    const random = randomOf(spec.seed + (range === '7d' ? 1 : 0));
    const raw = Array.from({ length: BUCKETS[range] }, (_, index) => {
        const minuteOfDay = (index * BUCKET_MINUTES[range]) % DAY_MINUTES;
        const rhythm = 1 + RHYTHM * Math.sin((minuteOfDay / DAY_MINUTES) * 2 * Math.PI - Math.PI / 2);
        const spike = random() < SPIKE_CHANCE ? spec.spikiness : 1;

        return rhythm * (0.4 + random()) * spike;
    });
    const sum = raw.reduce((left, right) => left + right, 0);

    return raw.map((value) => value * total / sum);
};

export const metricsOf = (range: AnalyticsRange): Metric[] => SPECS.map((spec) => ({
    id: spec.id,
    label: spec.label,
    unit: spec.unit,
    better: spec.better,
    points: pointsOf(spec, range),
    bucketMinutes: BUCKET_MINUTES[range],
    change: spec.changes[range]
}));
