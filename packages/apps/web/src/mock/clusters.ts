import { ago } from '@/mock/time';
import { Cluster } from '@science/contracts/clusters/domain';

export const clusters: Cluster[] = [
    {
        id: 'hpc-lab',
        name: 'Lab server',
        host: 'hpc-lab-01',
        os: 'linux',
        osVersion: 'Rocky Linux 9.4',
        status: 'online',
        cores: 128,
        memoryGb: 1024,
        diskGb: 20_000,
        gpus: [{ model: 'NVIDIA A100', memoryGb: 80, count: 4 }],
        runtime: 'Podman 5.2',
        load: 0.31,
        workspaceIds: ['ws-hea', 'ws-gb'],
        connectedAt: ago(60 * 24 * 20),
        lastSeenAt: ago(0)
    },
    {
        id: 'ws-office',
        name: 'Office workstation',
        host: 'ws-office',
        os: 'linux',
        osVersion: 'Ubuntu 24.04',
        status: 'busy',
        cores: 24,
        memoryGb: 64,
        diskGb: 2_000,
        gpus: [{ model: 'NVIDIA RTX 4090', memoryGb: 24, count: 1 }],
        runtime: 'Docker 29.5',
        load: 0.88,
        workspaceIds: ['ws-ptm', 'ws-wre'],
        connectedAt: ago(60 * 24 * 41),
        lastSeenAt: ago(0)
    },
    {
        id: 'win-lab',
        name: 'Analysis PC',
        host: 'LAB-ANALYSIS',
        os: 'windows',
        osVersion: 'Windows 11 24H2',
        status: 'online',
        cores: 16,
        memoryGb: 32,
        diskGb: 1_000,
        gpus: [{ model: 'NVIDIA RTX 3080', memoryGb: 10, count: 1 }],
        runtime: 'Docker Desktop on WSL 2',
        load: 0.04,
        workspaceIds: ['ws-mlip'],
        connectedAt: ago(60 * 24 * 12),
        lastSeenAt: ago(1)
    },
    {
        id: 'mbp',
        name: 'MacBook Pro',
        host: 'mbp-m4',
        os: 'macos',
        osVersion: 'macOS 15.5',
        status: 'offline',
        cores: 14,
        memoryGb: 48,
        diskGb: 1_000,
        gpus: [{ model: 'Apple M4 Max', memoryGb: 48, count: 1 }],
        runtime: 'OrbStack 1.9',
        load: 0,
        workspaceIds: [],
        connectedAt: ago(60 * 24 * 6),
        lastSeenAt: ago(60 * 19)
    }
];

export const clusterById = (id: string): Cluster | undefined => clusters.find((cluster) => cluster.id === id);
