import { ran } from '@/process';
import { ContainerRuntime } from '@/runtime';
import { ClusterOs, Gpu, MachineFacts } from '@science/contracts/clusters/domain';
import { readFile, statfs } from 'node:fs/promises';
import { availableParallelism, hostname, loadavg, release, totalmem, version } from 'node:os';

const GIB = 1024 ** 3;
const MIB_PER_GIB = 1024;
const DISK_GB = 1e9;
const LOAD_DIGITS = 100;
const OS_RELEASE = '/etc/os-release';
const NO_RUNTIME = 'No container runtime';
const SYSTEMS: Partial<Record<NodeJS.Platform, ClusterOs>> = { linux: 'linux', darwin: 'macos', win32: 'windows' };
const GPU_QUERY = ['--query-gpu=name,memory.total', '--format=csv,noheader,nounits'];

const fieldOf = (text: string, name: string): string => {
    const line = text.split('\n').find((entry) => entry.startsWith(`${name}=`)) ?? '';

    return line.slice(name.length + 1).replace(/^"|"$/g, '');
};

export const osVersionOf = (osRelease: string): string => [fieldOf(osRelease, 'NAME'), fieldOf(osRelease, 'VERSION_ID')].filter((part) => part !== '').join(' ');

export const gpusOf = (csv: string): Gpu[] => {
    const gpus = new Map<string, Gpu>();
    for(const line of csv.split('\n').filter((entry) => entry.trim() !== '')){
        const [model = '', memory = '0'] = line.split(',').map((part) => part.trim());
        const known = gpus.get(model);
        gpus.set(model, { model, memoryGb: Math.round(Number(memory) / MIB_PER_GIB), count: (known?.count ?? 0) + 1 });
    }

    return [...gpus.values()];
};

const linuxVersion = async (): Promise<string> => {
    const named = osVersionOf(await readFile(OS_RELEASE, 'utf8'));

    return named === '' ? `Linux ${release()}` : named;
};

const osVersion = async (os: ClusterOs): Promise<string> => {
    if(os === 'linux') return linuxVersion();
    if(os === 'windows') return version();
    const product = await ran('sw_vers', ['-productVersion']);

    return `macOS ${product.stdout.trim()}`;
};

const gpus = async (): Promise<Gpu[]> => {
    const query = await ran('nvidia-smi', GPU_QUERY);

    return query.isOk ? gpusOf(query.stdout) : [];
};

export const factsOf = async (root: string, runtime: ContainerRuntime | null): Promise<MachineFacts> => {
    const os = SYSTEMS[process.platform] ?? 'linux';
    const disk = await statfs(root);

    return {
        host: hostname(),
        os,
        osVersion: await osVersion(os),
        cores: availableParallelism(),
        memoryGb: Math.round(totalmem() / GIB),
        diskGb: Math.round(disk.blocks * disk.bsize / DISK_GB),
        gpus: await gpus(),
        runtime: runtime?.label ?? NO_RUNTIME
    };
};

export const loadOf = (): number => {
    const [lastMinute = 0] = loadavg();

    return Math.round(Math.min(1, lastMinute / availableParallelism()) * LOAD_DIGITS) / LOAD_DIGITS;
};
