import { get } from '@pollium/readable-contracts/routing';
import { AnalyticsRange, Metric } from './domain';

export interface MetricsQuery{
    range: AnalyticsRange;
}

export const analyticsRoutes = {
    metrics: get<Metric[], MetricsQuery>('/metrics')
};
