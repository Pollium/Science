export type AnalyticsRange = '24h' | '7d';

export type MetricUnit = 'usd' | 'count' | 'tokens' | 'hours';

export type Better = 'up' | 'down' | 'either';

export interface Metric{
    id: string;
    label: string;
    unit: MetricUnit;
    points: number[];
    bucketMinutes: number;
    change: number | null;
    better: Better;
}
