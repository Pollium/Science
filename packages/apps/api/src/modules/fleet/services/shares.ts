import Cluster from '@/modules/clusters/models/Cluster';
import { WORKSPACE_MAX_CORES, WORKSPACE_MAX_MEMORY_GB } from '@science/contracts/workspaces/limits';

const MACHINE_SHARE = 0.5;

const shareOf = (amount: number, most: number): number => Math.min(most, Math.max(1, Math.floor(amount * MACHINE_SHARE)));

export const workspaceLimitsOf = ({ cores, memoryGb }: Cluster): { cpuLimit: number; memoryGb: number } => ({ cpuLimit: shareOf(cores, WORKSPACE_MAX_CORES), memoryGb: shareOf(memoryGb, WORKSPACE_MAX_MEMORY_GB) });
