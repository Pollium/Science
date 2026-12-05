import { sampleId } from '@/modules/sample/services/sample-id';
import { SampleSeed } from '@/modules/sample/services/seed';
import Terminal from '@/modules/terminals/models/Terminal';
import TerminalLine from '@/modules/terminals/models/TerminalLine';
import { LineTone, TerminalLine as Line, TerminalState } from '@science/contracts/terminals/domain';

interface Run{
    seed: number;
    temperature: number;
    firstStep: number;
    firstSnapshot: number;
}

interface SampleTerminal{
    key: string;
    pipeline: string;
    workspace: string;
    agent: string;
    title: string;
    cwd: string;
    command: string;
    state: TerminalState;
    exitCode: number | null;
    startedMinutesAgo: number;
    lines: Line[];
}

const MINUTE_MS = 60_000;
const ATOMS = 64_000;
const BOLTZMANN_EV = 8.617e-5;
const COHESIVE_EV = -3.54;
const ATOMIC_VOLUME = 11.81;
const EXPANSION = 5.1e-5;
const STEPS_PER_ROW = 1_000;
const ROWS_PER_SNAPSHOT = 5;
const SNAPSHOTS = 400;
const HISTORY = 24;

const line = (text: string, tone: LineTone = 'plain'): Line => ({ text, tone });

const noise = (seed: number, index: number): number => {
    const value = Math.sin(seed * 12.9898 + index * 78.233) * 43_758.5453;

    return (value - Math.floor(value)) * 2 - 1;
};

const range = (from: number, to: number): number[] => Array.from({ length: Math.max(0, to - from) }, (_, index) => from + index);

const LAMMPS_HEAD = [
    line('LAMMPS (29 Aug 2024 - Update 1)', 'muted'),
    line('Reading data file ...', 'muted'),
    line('  orthogonal box = (0 0 0) to (43.38 43.38 400.6)', 'muted'),
    line('  64000 atoms', 'muted'),
    line('Per MPI rank memory allocation (min/avg/max) = 9.231 | 9.233 | 9.236 Mbytes', 'muted'),
    line(`${'Step'.padStart(9)}   ${'Temp'.padStart(6)}   ${'PotEng'.padStart(9)}   ${'Press'.padStart(5)}   ${'Volume'.padStart(6)}`, 'muted')
];

const thermo = (run: Run, row: number): Line => {
    const step = run.firstStep + row * STEPS_PER_ROW;
    const temperature = run.temperature + noise(run.seed, row) * 6;
    const energy = ATOMS * (COHESIVE_EV + 1.5 * BOLTZMANN_EV * temperature) + noise(run.seed + 1, row) * 40;
    const pressure = 420 + noise(run.seed + 2, row) * 260;
    const volume = ATOMS * ATOMIC_VOLUME * (1 + 3 * EXPANSION * (temperature - 300)) + noise(run.seed + 3, row) * 120;

    return line(`${String(step).padStart(9)}   ${temperature.toFixed(1).padStart(6)}   ${energy.toFixed(1).padStart(9)}   ${pressure.toFixed(1).padStart(5)}   ${volume.toFixed(0).padStart(6)}`);
};

const lammps = (run: Run, rows: number): Line[] => range(0, rows).flatMap((row) => {
    if((row + 1) % ROWS_PER_SNAPSHOT !== 0) return [thermo(run, row)];
    const snapshot = Math.min(SNAPSHOTS, run.firstSnapshot + Math.floor((row + 1) / ROWS_PER_SNAPSHOT));

    return [thermo(run, row), line(`Wrote dumps/snap.${String(snapshot).padStart(4, '0')}.lmp, snapshot ${snapshot} of ${SNAPSHOTS}`, 'muted')];
});

const CLASSIFIERS = [
    { name: 'ptm', mean: 0.912 },
    { name: 'a-cna', mean: 0.897 },
    { name: 'cna', mean: 0.704 },
    { name: 'baa', mean: 0.689 },
    { name: 'joint', mean: 0.981 }
];

const classified = (seed: number, first: number, index: number): Line => {
    const scores = CLASSIFIERS.map((classifier, position) => `${classifier.name} ${(classifier.mean + noise(seed + position, index) * 0.012).toFixed(3)}`);

    return line(`snapshot ${String(first + index).padStart(3, '0')}/${SNAPSHOTS}  ${scores.join('  ')}`);
};

const slab = (temperature: number): string => `mpirun -np 8 lmp -in ../../sim/slab.in -var T ${temperature} -var seed 4`;

const TERMINALS: SampleTerminal[] = [
    { key: 'ptm-lammps-085', pipeline: 'ptm-thermal', workspace: 'ws-ptm', agent: 'exp-1', title: 'LAMMPS at 0.85 Tm', cwd: '/workspace/runs/T1128', command: slab(1128), state: 'running', exitCode: null, startedMinutesAgo: 131, lines: [...LAMMPS_HEAD, ...lammps({ seed: 11, temperature: 1128, firstStep: 690_000, firstSnapshot: 138 }, HISTORY)] },
    { key: 'ptm-lammps-090', pipeline: 'ptm-thermal', workspace: 'ws-ptm', agent: 'exp-2', title: 'LAMMPS at 0.90 Tm', cwd: '/workspace/runs/T1194', command: slab(1194), state: 'running', exitCode: null, startedMinutesAgo: 58, lines: [...LAMMPS_HEAD, ...lammps({ seed: 29, temperature: 1194, firstStep: 300_000, firstSnapshot: 60 }, HISTORY)] },
    {
        key: 'ptm-classify', pipeline: 'ptm-thermal', workspace: 'ws-ptm', agent: 'analyst', title: 'Classifying the 0.80 Tm snapshots', cwd: '/workspace', command: 'python analysis/accuracy.py --temperature 0.80 --classifiers ptm,a-cna,cna,baa,joint', state: 'running', exitCode: null, startedMinutesAgo: 37,
        lines: [line('Loaded 400 snapshots from runs/T1062/dumps, 64000 atoms each', 'muted'), line('Fault layers found at z = 199.6 and 201.7 A by the reference stacking', 'muted'), ...range(0, HISTORY).map((index) => classified(47, 212, index))]
    },
    {
        key: 'ptm-lammps-095', pipeline: 'ptm-thermal', workspace: 'ws-ptm', agent: 'exp-2', title: 'LAMMPS at 0.95 Tm', cwd: '/workspace/runs/T1261', command: slab(1261), state: 'failed', exitCode: 1, startedMinutesAgo: 212,
        lines: [...LAMMPS_HEAD, ...lammps({ seed: 61, temperature: 1261, firstStep: 120_000, firstSnapshot: 24 }, 9), line('ERROR: Lost atoms: original 64000 current 63991 (src/thermo.cpp:488)', 'error'), line('Last command: run 2000000', 'muted'), line('Process exited with code 1 after 1h 04m', 'muted')]
    },
    {
        key: 'ptm-lammps-070', pipeline: 'ptm-thermal', workspace: 'ws-ptm', agent: 'exp-1', title: 'LAMMPS at 0.70 Tm', cwd: '/workspace/runs/T929', command: slab(929), state: 'finished', exitCode: 0, startedMinutesAgo: 364,
        lines: [...LAMMPS_HEAD, ...lammps({ seed: 73, temperature: 929, firstStep: 1_960_000, firstSnapshot: 392 }, 12), line('Loop time of 6131.4 on 8 procs for 2000000 steps with 64000 atoms', 'muted'), line('Wrote 400 snapshots to dumps/', 'ok'), line('Total wall time: 1:42:11', 'muted'), line('Process exited with code 0', 'muted')]
    },
    {
        key: 'ptm-figure-1', pipeline: 'ptm-thermal', workspace: 'ws-ptm', agent: 'figures', title: 'Figure 1', cwd: '/workspace', command: 'python scripts/figures/fig1.py', state: 'finished', exitCode: 0, startedMinutesAgo: 24,
        lines: [line('Read data/fig1_data.csv, 8 temperatures and 4 classifiers', 'muted'), line('Venue arxiv, full width, 178 by 62 mm'), line('figkit check passed: fonts 7 to 8 pt, no overlaps, legend inside the axes', 'ok'), line('Wrote figures/fig1.pdf and figures/fig1.svg'), line('Process exited with code 0', 'muted')]
    },
    {
        key: 'ptm-latexmk', pipeline: 'ptm-thermal', workspace: 'ws-ptm', agent: 'writer', title: 'Building the paper on every save', cwd: '/workspace/paper', command: 'latexmk -pvc -interaction=nonstopmode main.tex', state: 'idle', exitCode: null, startedMinutesAgo: 96,
        lines: [line('Rc files read: latexmkrc', 'muted'), line('Latexmk: applying rule pdflatex...', 'muted'), line('Output written on build/main.pdf (2 pages, 227217 bytes).'), line('Latexmk: All targets (build/main.pdf) are up-to-date', 'ok'), line('=== Watching for updated files. Use ctrl/C to stop ...', 'muted')]
    },
    {
        key: 'ptm-environment', pipeline: 'ptm-thermal', workspace: 'ws-ptm', agent: 'env', title: 'Installing the toolchain', cwd: '/workspace', command: 'bash env/install.sh', state: 'finished', exitCode: 0, startedMinutesAgo: 1_210,
        lines: [
            line('+ sudo apt-get install -y lammps', 'muted'),
            line('Setting up lammps (20240829+dfsg-1) ...'),
            line('+ uv pip install ovito==3.12.1 numpy==2.3.1 scipy==1.16.0 pandas==2.3.0 pyarrow==21.0.0', 'muted'),
            line('Resolved 14 packages in 1.21s'),
            line('Installed 14 packages in 3.40s'),
            line('+ lmp -h | head -1', 'muted'),
            line('Large-scale Atomic/Molecular Massively Parallel Simulator - 29 Aug 2024 - Update 1'),
            line('Wrote env/lock.json with 14 Python packages and 3 system packages', 'ok'),
            line('Process exited with code 0', 'muted')
        ]
    },
    {
        key: 'wre-figures', pipeline: 'wre-revision', workspace: 'ws-wre', agent: 'figures', title: 'Re-rendering figure 3', cwd: '/workspace', command: 'python figures/fig3.py --data data/fig3.csv', state: 'finished', exitCode: 0, startedMinutesAgo: 1_900,
        lines: [line('Read data/fig3.csv, 64 by 64 cells'), line('Colour map cividis, 0 to 10 at.% Re'), line('figkit check passed: one REVTeX column, 86 mm wide, fonts 7 to 8 pt', 'ok'), line('Wrote figures/fig3.pdf'), line('Process exited with code 0', 'muted')]
    },
    {
        key: 'mlip-train', pipeline: 'mlip-uq', workspace: 'ws-mlip', agent: 'exp-1', title: 'Training the evidential model', cwd: '/workspace', command: 'python train.py --model evidential --dataset w-defects --epochs 400', state: 'finished', exitCode: 0, startedMinutesAgo: 9_800,
        lines: [
            line('CUDA device 0: NVIDIA RTX 4090, 24 GB', 'muted'),
            ...range(0, 8).map((index) => line(`epoch ${String(350 + index * 7).padStart(3, '0')}   energy MAE ${(3.12 - index * 0.04).toFixed(2)} meV/atom   force MAE ${(61.4 - index * 0.6).toFixed(1)} meV/A   nll ${(-1.84 - index * 0.01).toFixed(2)}`)),
            line('Saved checkpoints/evidential-final.pt', 'ok'),
            line('Process exited with code 0', 'muted')
        ]
    }
];

export const seedTerminals: SampleSeed = async (labId) => {
    for(const { key, pipeline, workspace, agent, startedMinutesAgo, lines, ...terminal } of TERMINALS){
        const id = sampleId(labId, `terminal:${key}`);
        await Terminal.create({
            ...terminal,
            id,
            labId,
            workspaceId: sampleId(labId, `workspace:${workspace}`),
            pipelineId: sampleId(labId, `pipeline:${pipeline}`),
            agentId: sampleId(labId, `agent:${pipeline}:${agent}`),
            startedAt: new Date(Date.now() - startedMinutesAgo * MINUTE_MS)
        }).save();
        await TerminalLine.insert(lines.map((entry, seq) => TerminalLine.create({ ...entry, terminalId: id, seq })));
    }
};
