import { get } from '@pollium/readable-contracts/routing';
import { Activity, AnalyticsRange, Metric } from './domain';

export interface MetricsQuery{
    range: AnalyticsRange;
}

export const analyticsRoutes = {
    metrics: get<Metric[], MetricsQuery>('/metrics'),
    activity: get<Activity>('/activity')
};
