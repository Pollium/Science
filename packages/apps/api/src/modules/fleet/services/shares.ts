import Cluster from '@/modules/clusters/models/Cluster';

const MACHINE_SHARE = 0.5;
const MAX_CORES = 16;
const MAX_MEMORY_GB = 32;

const shareOf = (amount: number, most: number): number => Math.min(most, Math.max(1, Math.floor(amount * MACHINE_SHARE)));

export const workspaceLimitsOf = ({ cores, memoryGb }: Cluster): { cpuLimit: number; memoryGb: number } => ({ cpuLimit: shareOf(cores, MAX_CORES), memoryGb: shareOf(memoryGb, MAX_MEMORY_GB) });
