import { Cluster } from '@science/contracts/clusters/domain';

export const HOT = 0.85;

export const amountOf = (gb: number): string => gb >= 1000 ? `${Math.round(gb / 100) / 10} TB` : `${Math.round(gb)} GB`;

export const pairOf = (used: number, total: number): string => {
    const unit = total >= 1000 ? 'TB' : 'GB';
    const scale = unit === 'TB' ? 1000 : 1;
    const round = (gb: number) => unit === 'TB' ? Math.round(gb / scale * 10) / 10 : Math.round(gb);

    return `${round(used)} / ${round(total)} ${unit}`;
};

export const usageLabel = (used: number | null, total: number): string => used === null ? amountOf(total) : pairOf(used, total);

export const memoryLabel = (cluster: Cluster): string => {
    const memory = usageLabel(cluster.memoryUsedGb, cluster.memoryGb);
    if(cluster.swapGb === null || cluster.swapGb === 0) return memory;

    return `${memory} · swap ${usageLabel(cluster.swapUsedGb, cluster.swapGb)}`;
};

export const scienceMemoryOf = (cluster: Cluster): number => cluster.workloads.reduce((sum, workload) => sum + (workload.memoryUsedGb ?? 0), 0);
