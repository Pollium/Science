import { ran } from '@/process';
import { ContainerRuntime } from '@/runtime';
import { WorkspaceUsage } from '@science/contracts/runner/domain';
import { statfs } from 'node:fs/promises';
import { freemem, totalmem } from 'node:os';

export interface MachineUsage{
    memoryUsedGb: number;
    diskUsedGb: number;
    workspaces: WorkspaceUsage[];
}

const GIB = 1024 ** 3;
const DISK_GB = 1e9;
const TENTHS = 10;
const WORKSPACE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const AMOUNT = /^([\d.]+)\s*([kmgtp]?i?b)$/i;
const STATS = ['stats', '--no-stream', '--format', '{{.Name}}\t{{.MemUsage}}'];
const UNITS: Record<string, number> = {
    b: 1, kb: 1e3, mb: 1e6, gb: 1e9, tb: 1e12,
    kib: 1024, mib: 1024 ** 2, gib: 1024 ** 3, tib: 1024 ** 4
};

const tenths = (value: number): number => Math.round(value * TENTHS) / TENTHS;

export const bytesOf = (amount: string): number | null => {
    const [, digits = '', unit = ''] = AMOUNT.exec(amount.trim()) ?? [];
    const scale = UNITS[unit.toLowerCase()];

    return scale === undefined || digits === '' ? null : Number(digits) * scale;
};

export const workspaceUsageOf = (stats: string, prefix: string): WorkspaceUsage[] => stats.split('\n').flatMap((line): WorkspaceUsage[] => {
    const [name = '', memory = ''] = line.split('\t');
    const workspaceId = name.startsWith(prefix) ? name.slice(prefix.length) : '';
    const bytes = bytesOf(memory.split('/')[0] ?? '');
    if(!WORKSPACE_ID.test(workspaceId) || bytes === null) return [];

    return [{ workspaceId, memoryGb: tenths(bytes / GIB) }];
});

export const usageOf = async (root: string, runtime: ContainerRuntime | null, prefix: string): Promise<MachineUsage> => {
    const disk = await statfs(root);
    const stats = runtime === null ? null : await ran(runtime.command, STATS);

    return {
        memoryUsedGb: tenths((totalmem() - freemem()) / GIB),
        diskUsedGb: Math.round((disk.blocks - disk.bavail) * disk.bsize / DISK_GB),
        workspaces: stats?.isOk === true ? workspaceUsageOf(stats.stdout, prefix) : []
    };
};
