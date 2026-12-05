import UsageEvent from '@/modules/analytics/models/UsageEvent';
import { UsageMetric } from '@science/contracts/analytics/domain';

export interface UsageEntry{
    labId: string;
    metric: UsageMetric;
    amount: number;
    pipelineId: string | null;
    gatewayId: string | null;
}

export interface GatewayUsage{
    requests: number;
    spend: number;
}

interface GatewayTotal{
    gatewayId: string;
    metric: UsageMetric;
    total: number | string;
}

const DAY_MS = 86_400_000;
const GATEWAY_METRICS: UsageMetric[] = ['requests', 'spend'];

export const recordEntries = async (entries: UsageEntry[]): Promise<void> => {
    const at = new Date();
    const counted = entries.filter((entry) => entry.amount !== 0);
    if(counted.length === 0) return;
    await UsageEvent.insert(counted.map((entry) => UsageEvent.create({ ...entry, at })));
};

export const recordUsage = (labId: string, metric: UsageMetric, amount: number, pipelineId?: string): Promise<void> => recordEntries([{ labId, metric, amount, pipelineId: pipelineId ?? null, gatewayId: null }]);

export const usageByGateway = async (labId: string): Promise<Map<string, GatewayUsage>> => {
    const rows = await UsageEvent.createQueryBuilder('event')
        .select('event.gatewayId', 'gatewayId')
        .addSelect('event.metric', 'metric')
        .addSelect('SUM(event.amount)', 'total')
        .where('event.labId = :labId', { labId })
        .andWhere('event.gatewayId IS NOT NULL')
        .andWhere('event.metric IN (:...metrics)', { metrics: GATEWAY_METRICS })
        .andWhere('event.at >= :since', { since: new Date(Date.now() - DAY_MS) })
        .groupBy('event.gatewayId')
        .addGroupBy('event.metric')
        .getRawMany<GatewayTotal>();
    const usage = new Map<string, GatewayUsage>();
    for(const row of rows){
        const known = usage.get(row.gatewayId) ?? { requests: 0, spend: 0 };
        usage.set(row.gatewayId, row.metric === 'requests' ? { ...known, requests: Number(row.total) } : { ...known, spend: Number(row.total) });
    }

    return usage;
};
