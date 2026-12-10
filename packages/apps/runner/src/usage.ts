import { ran } from '@/process';
import { ContainerRuntime } from '@/runtime';
import { WorkspaceUsage } from '@science/contracts/runner/domain';
import { readFile, statfs } from 'node:fs/promises';
import { freemem, totalmem } from 'node:os';

export interface Swap{
    swapGb: number;
    swapUsedGb: number;
}

export interface MachineUsage extends Partial<Swap>{
    memoryUsedGb: number;
    diskUsedGb: number;
    workspaces: WorkspaceUsage[];
}

const KIB = 1024;
const MIB = 1024 ** 2;
const GIB = 1024 ** 3;
const DISK_GB = 1e9;
const TENTHS = 10;
const WORKSPACE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const AMOUNT = /^([\d.]+)\s*([kmgtp]?i?b)$/i;
const MEMINFO = '/proc/meminfo';
const SWAPUSAGE = /total = ([\d.]+)M\s+used = ([\d.]+)M/;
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

const kibOf = (meminfo: string, field: string): number | null => {
    const line = meminfo.split('\n').find((entry) => entry.startsWith(`${field}:`)) ?? '';
    const amount = Number.parseInt(line.slice(field.length + 1), 10);

    return Number.isNaN(amount) ? null : amount;
};

export const meminfoSwapOf = (meminfo: string): Swap | null => {
    const total = kibOf(meminfo, 'SwapTotal');
    const free = kibOf(meminfo, 'SwapFree');
    if(total === null || free === null) return null;

    return { swapGb: tenths(total * KIB / GIB), swapUsedGb: tenths((total - free) * KIB / GIB) };
};

export const swapUsageOf = (sysctl: string): Swap | null => {
    const [, total, used] = SWAPUSAGE.exec(sysctl) ?? [];
    if(total === undefined || used === undefined) return null;

    return { swapGb: tenths(Number(total) * MIB / GIB), swapUsedGb: tenths(Number(used) * MIB / GIB) };
};

const swapOf = async (): Promise<Swap | null> => {
    if(process.platform === 'linux') return meminfoSwapOf(await readFile(MEMINFO, 'utf8'));
    if(process.platform !== 'darwin') return null;
    const sysctl = await ran('sysctl', ['-n', 'vm.swapusage']);

    return sysctl.isOk ? swapUsageOf(sysctl.stdout) : null;
};

export const usageOf = async (root: string, runtime: ContainerRuntime | null, prefix: string): Promise<MachineUsage> => {
    const disk = await statfs(root);
    const stats = runtime === null ? null : await ran(runtime.command, STATS);
    const swap = await swapOf();

    return {
        memoryUsedGb: tenths((totalmem() - freemem()) / GIB),
        ...swap,
        diskUsedGb: Math.round((disk.blocks - disk.bavail) * disk.bsize / DISK_GB),
        workspaces: stats?.isOk === true ? workspaceUsageOf(stats.stdout, prefix) : []
    };
};
