import UsageEvent from '@/modules/analytics/models/UsageEvent';
import { onSqlite } from '@pollium/readable/database/dialect';
import { AnalyticsRange, Better, Metric, MetricUnit, UsageMetric } from '@science/contracts/analytics/domain';

interface Spec{
    id: UsageMetric;
    label: string;
    unit: MetricUnit;
    better: Better;
}

interface BucketTotal{
    metric: UsageMetric;
    bucket: number | string;
    total: number | string;
}

const SPECS: Spec[] = [
    { id: 'spend', label: 'Inference spend', unit: 'usd', better: 'down' },
    { id: 'messages', label: 'Agent messages', unit: 'count', better: 'up' },
    { id: 'tokens', label: 'Tokens', unit: 'tokens', better: 'down' },
    { id: 'compute', label: 'Compute hours', unit: 'hours', better: 'either' },
    { id: 'objections', label: 'Objections raised', unit: 'count', better: 'either' },
    { id: 'exported', label: 'Papers exported', unit: 'count', better: 'up' }
];

const BUCKETS: Record<AnalyticsRange, number> = { '24h': 48, '7d': 42 };
const BUCKET_MINUTES: Record<AnalyticsRange, number> = { '24h': 30, '7d': 240 };
const WINDOWS = 2;
const MINUTE_SECONDS = 60;
const SECOND_MS = 1_000;
const DAY_SECONDS = 86_400;
const PERCENT = 100;

const POSTGRES_BUCKET = 'FLOOR(EXTRACT(EPOCH FROM (event.at - CAST(:start AS timestamp))) / :seconds)';
const SQLITE_BUCKET = `CAST((julianday(event.at) - julianday(:start)) * ${DAY_SECONDS} / :seconds AS INTEGER)`;

const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);

const totalsOf = (labId: string, start: Date, seconds: number): Promise<BucketTotal[]> => {
    const query = UsageEvent.createQueryBuilder('event');

    return query
        .select('event.metric', 'metric')
        .addSelect(onSqlite(query.connection) ? SQLITE_BUCKET : POSTGRES_BUCKET, 'bucket')
        .addSelect('SUM(event.amount)', 'total')
        .where('event.labId = :labId', { labId })
        .andWhere('event.metric IN (:...metrics)', { metrics: SPECS.map((spec) => spec.id) })
        .andWhere('event.at >= :start', { start })
        .setParameter('seconds', seconds)
        .groupBy('metric')
        .addGroupBy('bucket')
        .getRawMany<BucketTotal>();
};

const seriesOf = (totals: BucketTotal[], metric: UsageMetric, length: number): number[] => {
    const series = Array.from({ length }, () => 0);
    for(const row of totals){
        if(row.metric !== metric) continue;
        series[Math.min(length - 1, Number(row.bucket))] += Number(row.total);
    }

    return series;
};

const changeOf = (previous: number, current: number): number | null => previous === 0 ? null : (current - previous) / previous * PERCENT;

export const metricsOf = async (labId: string, range: AnalyticsRange): Promise<Metric[]> => {
    const count = BUCKETS[range];
    const seconds = BUCKET_MINUTES[range] * MINUTE_SECONDS;
    const start = new Date(Date.now() - WINDOWS * count * seconds * SECOND_MS);
    const totals = await totalsOf(labId, start, seconds);

    return SPECS.map((spec) => {
        const series = seriesOf(totals, spec.id, WINDOWS * count);
        const points = series.slice(count);

        return { ...spec, points, bucketMinutes: BUCKET_MINUTES[range], change: changeOf(sum(series.slice(0, count)), sum(points)) };
    });
};
