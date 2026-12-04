import { Workspace } from '@science/contracts/workspaces/domain';

const EDITOR_URL = import.meta.env.VITE_WORKSPACE_URL ?? 'http://localhost:8443/?folder=/workspace';

const BASE_IMAGE = 'ghcr.io/pollium/science-workspace:24.04';

export const workspaces: Workspace[] = [
    {
        id: 'ws-ptm',
        pipelineId: 'ptm-thermal',
        clusterId: 'ws-office',
        image: BASE_IMAGE,
        path: '/workspace',
        editorUrl: EDITOR_URL,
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
    { id: 'ws-hea', pipelineId: 'hea-cryo', clusterId: 'hpc-lab', image: BASE_IMAGE, path: '/workspace', editorUrl: EDITOR_URL, cpuLimit: 64, memoryGb: 256, tools: [{ name: 'TeX Live', version: '2025', reason: 'Builds the arXiv template' }] },
    { id: 'ws-wre', pipelineId: 'wre-revision', clusterId: 'ws-office', image: BASE_IMAGE, path: '/workspace', editorUrl: EDITOR_URL, cpuLimit: 8, memoryGb: 16, tools: [{ name: 'TeX Live', version: '2025', reason: 'Builds the imported REVTeX sources' }, { name: 'matplotlib', version: '3.10', reason: 'Re-renders figures 2 to 5 from data/' }] },
    { id: 'ws-gb', pipelineId: 'gb-diffusion', clusterId: 'hpc-lab', image: BASE_IMAGE, path: '/workspace', editorUrl: EDITOR_URL, cpuLimit: 32, memoryGb: 128, tools: [] },
    { id: 'ws-mlip', pipelineId: 'mlip-uq', clusterId: 'win-lab', image: BASE_IMAGE, path: '/workspace', editorUrl: EDITOR_URL, cpuLimit: 16, memoryGb: 28, tools: [{ name: 'PyTorch', version: '2.8 (CUDA 12.8)', reason: 'Trains the evidential and ensemble models' }, { name: 'NequIP', version: '0.7', reason: 'The equivariant architecture under test' }] }
];

export const workspaceById = (id: string): Workspace | undefined => workspaces.find((workspace) => workspace.id === id);
