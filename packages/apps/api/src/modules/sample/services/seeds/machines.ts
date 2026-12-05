import Cluster from '@/modules/clusters/models/Cluster';
import { hashOf } from '@/modules/clusters/services/secrets';
import { sampleId } from '@/modules/sample/services/sample-id';
import { SampleSeed } from '@/modules/sample/services/seed';
import Workspace from '@/modules/workspaces/models/Workspace';
import { MachineFacts } from '@science/contracts/clusters/domain';
import { InstalledTool } from '@science/contracts/workspaces/domain';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

interface SampleCluster extends MachineFacts{
    key: string;
    name: string;
    joinedDaysAgo: number;
    seenMinutesAgo: number;
}

interface SampleWorkspace{
    key: string;
    pipeline: string;
    cluster: string;
    image: string;
    path: string;
    cpuLimit: number;
    memoryGb: number;
    tools: InstalledTool[];
}

const MINUTE_MS = 60_000;
const DAY_MINUTES = 60 * 24;
const LOCAL = 'ws-office';
const CHECKOUT = fileURLToPath(new URL('../../../../../../../../', import.meta.url));
const LOCAL_IMAGE = 'science-workspace:dev';
const BASE_IMAGE = 'ghcr.io/pollium/science-workspace:24.04';
const REMOTE_ROOT = '/home/scientist/science';
const TEX = { name: 'TeX Live', version: '2025', reason: 'Builds the arXiv template' };

const CLUSTERS: SampleCluster[] = [
    { key: 'hpc-lab', name: 'Lab server', host: 'hpc-lab-01', os: 'linux', osVersion: 'Rocky Linux 9.4', cores: 128, memoryGb: 1024, diskGb: 20_000, gpus: [{ model: 'NVIDIA A100', memoryGb: 80, count: 4 }], runtime: 'Podman 5.2', joinedDaysAgo: 20, seenMinutesAgo: 0 },
    { key: LOCAL, name: 'Office workstation', host: 'ws-office', os: 'linux', osVersion: 'Ubuntu 24.04', cores: 24, memoryGb: 64, diskGb: 2_000, gpus: [{ model: 'NVIDIA RTX 4090', memoryGb: 24, count: 1 }], runtime: 'Docker 29.5', joinedDaysAgo: 41, seenMinutesAgo: 0 },
    { key: 'win-lab', name: 'Analysis PC', host: 'LAB-ANALYSIS', os: 'windows', osVersion: 'Windows 11 24H2', cores: 16, memoryGb: 32, diskGb: 1_000, gpus: [{ model: 'NVIDIA RTX 3080', memoryGb: 10, count: 1 }], runtime: 'Docker Desktop on WSL 2', joinedDaysAgo: 12, seenMinutesAgo: 1 },
    { key: 'mbp', name: 'MacBook Pro', host: 'mbp-m4', os: 'macos', osVersion: 'macOS 15.5', cores: 14, memoryGb: 48, diskGb: 1_000, gpus: [{ model: 'Apple M4 Max', memoryGb: 48, count: 1 }], runtime: 'OrbStack 1.9', joinedDaysAgo: 6, seenMinutesAgo: 60 * 19 }
];

const WORKSPACES: SampleWorkspace[] = [
    {
        key: 'ws-ptm',
        pipeline: 'ptm-thermal',
        cluster: LOCAL,
        image: LOCAL_IMAGE,
        path: join(CHECKOUT, 'deploy/workspace/demo'),
        cpuLimit: 16,
        memoryGb: 48,
        tools: [
            { name: 'LAMMPS', version: '29 Aug 2024', reason: 'Runs the stacking-fault slabs at eight temperatures' },
            { name: 'OVITO', version: '3.12 (Python)', reason: 'Reference PTM, adaptive CNA, CNA and bond-angle classifiers' },
            { name: 'NumPy · SciPy', version: '2.3 · 1.16', reason: 'Per-layer accuracy and bootstrap intervals' },
            { name: 'pandas · pyarrow', version: '2.3 · 21.0', reason: 'Accuracy tables written as Parquet' },
            { name: 'matplotlib', version: '3.10', reason: 'Figures through craft/figkit at print width' },
            { name: 'TeX Live', version: '2025', reason: 'Builds the arXiv template with latexmk' }
        ]
    },
    { key: 'ws-hea', pipeline: 'hea-cryo', cluster: 'hpc-lab', image: BASE_IMAGE, path: `${REMOTE_ROOT}/hea-cryo`, cpuLimit: 64, memoryGb: 256, tools: [TEX] },
    { key: 'ws-wre', pipeline: 'wre-revision', cluster: LOCAL, image: LOCAL_IMAGE, path: join(CHECKOUT, 'deploy/workspace/revision'), cpuLimit: 8, memoryGb: 16, tools: [{ name: 'TeX Live', version: '2025', reason: 'Builds the imported REVTeX sources' }, { name: 'matplotlib', version: '3.10', reason: 'Re-renders figures 2 to 5 from data/' }] },
    { key: 'ws-gb', pipeline: 'gb-diffusion', cluster: 'hpc-lab', image: BASE_IMAGE, path: `${REMOTE_ROOT}/gb-diffusion`, cpuLimit: 32, memoryGb: 128, tools: [] },
    { key: 'ws-mlip', pipeline: 'mlip-uq', cluster: 'win-lab', image: BASE_IMAGE, path: `${REMOTE_ROOT}/mlip-uq`, cpuLimit: 16, memoryGb: 28, tools: [{ name: 'PyTorch', version: '2.8 (CUDA 12.8)', reason: 'Trains the evidential and ensemble models' }, { name: 'NequIP', version: '0.7', reason: 'The equivariant architecture under test' }] }
];

const ago = (minutes: number): Date => new Date(Date.now() - minutes * MINUTE_MS);

const localCredential = (): string | null => {
    const credential = process.env.RUNNER_CREDENTIAL ?? '';

    return credential === '' ? null : hashOf(credential);
};

const editorUrl = (): string => `http://localhost:${process.env.WORKSPACE_PORT ?? '8443'}/?folder=/workspace`;

export const seedMachines: SampleSeed = async (labId) => {
    for(const { key, joinedDaysAgo, seenMinutesAgo, ...facts } of CLUSTERS){
        await Cluster.create({ ...facts, id: sampleId(labId, `cluster:${key}`), labId, load: 0, isConnected: false, connectedAt: ago(joinedDaysAgo * DAY_MINUTES), lastSeenAt: ago(seenMinutesAgo), credentialHash: key === LOCAL ? localCredential() : null }).save();
    }
    for(const { key, pipeline, cluster, ...workspace } of WORKSPACES){
        await Workspace.create({ ...workspace, id: sampleId(labId, `workspace:${key}`), labId, pipelineId: sampleId(labId, `pipeline:${pipeline}`), clusterId: sampleId(labId, `cluster:${cluster}`), editorUrl: editorUrl() }).save();
    }
};
