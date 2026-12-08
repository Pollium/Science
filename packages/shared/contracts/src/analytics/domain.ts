export type AnalyticsRange = '24h' | '7d';

export type MetricUnit = 'usd' | 'count' | 'tokens' | 'hours';

export type Better = 'up' | 'down' | 'either';

export type UsageMetric = 'requests' | 'spend' | 'tokens' | 'messages' | 'objections' | 'compute' | 'exported';

export interface Metric{
    id: string;
    label: string;
    unit: MetricUnit;
    points: number[];
    bucketMinutes: number;
    change: number | null;
    better: Better;
}

export interface PipelineActivity{
    pipelineId: string;
    working: number;
}

export interface Activity{
    working: number;
    pipelines: PipelineActivity[];
}
