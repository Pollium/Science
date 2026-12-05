import { ago } from '@/mock/time';
import { PipelineTask, TaskEvent, TaskState } from '@science/contracts/tasks/domain';

interface Seed{
    title: string;
    state: TaskState;
    owner: string | null;
    by?: string;
    minutesAgo: number;
    note?: string;
}

const tasksFrom = (pipelineId: string, seeds: Seed[]): PipelineTask[] => seeds.map((seed, index) => ({
    id: `${pipelineId}:t${index + 1}`,
    pipelineId,
    title: seed.title,
    state: seed.state,
    ownerId: seed.owner === null ? null : `${pipelineId}:${seed.owner}`,
    addedById: `${pipelineId}:${seed.by ?? 'orchestrator'}`,
    addedAt: ago(seed.minutesAgo),
    note: seed.note ?? ''
}));

const PLAN_MINUTES = 1_500;

const ptm = tasksFrom('ptm-thermal', [
    { title: 'Read the five seed papers and the work they cite on classifier validation', state: 'done', owner: 'survey-1', minutesAgo: PLAN_MINUTES },
    { title: 'Follow citations forward from Larsen and coworkers (2016)', state: 'done', owner: 'survey-2', minutesAgo: PLAN_MINUTES },
    { title: 'Search for learned classifiers tested above 0.8 Tm', state: 'done', owner: 'survey-3', minutesAgo: PLAN_MINUTES },
    { title: 'Confirm that no study tests classifiers at a stacking fault near melting', state: 'done', owner: 'novelty', minutesAgo: PLAN_MINUTES },
    { title: 'Write the benchmark plan and the joint-template classifier', state: 'done', owner: 'method', minutesAgo: PLAN_MINUTES },
    { title: 'Install LAMMPS, OVITO 3.12 and TeX Live, and pin the image', state: 'done', owner: 'env', minutesAgo: PLAN_MINUTES },
    { title: 'Run the Cu fault slab at 0.70 Tm', state: 'done', owner: 'exp-1', minutesAgo: PLAN_MINUTES },
    { title: 'Run the Cu fault slab at 0.80 Tm', state: 'done', owner: 'exp-1', minutesAgo: PLAN_MINUTES },
    { title: 'Resolve every reference to a DOI and check what it is cited for', state: 'done', owner: 'citations', minutesAgo: PLAN_MINUTES },
    { title: 'Draw figure 1, bulk and fault accuracy against temperature', state: 'done', owner: 'figures', minutesAgo: PLAN_MINUTES },
    { title: 'Run the Cu fault slab at 0.95 Tm', state: 'dropped', owner: 'exp-2', minutesAgo: PLAN_MINUTES, note: 'The slab lost atoms to the melt after 1 ns' },
    { title: 'Run the Cu fault slab at 0.85 Tm', state: 'active', owner: 'exp-1', minutesAgo: PLAN_MINUTES },
    { title: 'Run the Cu fault slab at 0.90 Tm', state: 'active', owner: 'exp-2', minutesAgo: PLAN_MINUTES },
    { title: 'Classify the 0.80 Tm snapshots with all five classifiers', state: 'active', owner: 'analyst', minutesAgo: PLAN_MINUTES },
    { title: 'Draft the introduction around the gap the survey found', state: 'active', owner: 'writer', minutesAgo: PLAN_MINUTES },
    { title: 'Second pass on the abstract, rhythm and stress positions', state: 'active', owner: 'editor', minutesAgo: 240, by: 'editor' },
    { title: 'Rerun 0.95 Tm with a fault area twice as large', state: 'pending', owner: 'exp-2', minutesAgo: 190, by: 'lead' },
    { title: 'Add an Al slab with the Mishin potential at the same eight temperatures', state: 'pending', owner: null, minutesAgo: 42, by: 'reviewer' },
    { title: 'Fix the joint-template cutoff from the first accuracy curve', state: 'pending', owner: 'method', minutesAgo: PLAN_MINUTES },
    { title: 'Write the methods section', state: 'pending', owner: 'writer', minutesAgo: PLAN_MINUTES },
    { title: 'Draw figure 2, accuracy against the second-shell distance', state: 'pending', owner: 'figures', minutesAgo: PLAN_MINUTES },
    { title: 'Run the prose gate and the reviewer pass on the full draft', state: 'pending', owner: 'editor', minutesAgo: PLAN_MINUTES }
]);

const hea = tasksFrom('hea-cryo', [
    { title: 'Collect the experimental twinning stresses in CrMnFeCoNi from 77 K to 293 K', state: 'done', owner: 'survey-1', minutesAgo: 900 },
    { title: 'Review short-range order in CrCoNi and CrMnFeCoNi, simulation and experiment', state: 'done', owner: 'survey-2', minutesAgo: 900 },
    { title: 'Compare the interatomic potentials fitted for the Cantor alloy', state: 'done', owner: 'survey-3', minutesAgo: 900 },
    { title: 'Test three candidate questions against the literature', state: 'done', owner: 'novelty', minutesAgo: 900 },
    { title: 'Estimate the compute for hybrid MC/MD equilibration', state: 'done', owner: 'method', minutesAgo: 300, by: 'lead' },
    { title: 'Get your approval for the question', state: 'active', owner: 'lead', minutesAgo: 20, by: 'novelty' },
    { title: 'Install LAMMPS with the MC package', state: 'pending', owner: 'env', minutesAgo: 900 },
    { title: 'Equilibrate three order states with five seeds each', state: 'pending', owner: 'exp-1', minutesAgo: 900 },
    { title: 'Shear each state at 77 K and record the twinning onset', state: 'pending', owner: 'exp-1', minutesAgo: 900 },
    { title: 'Write the paper once the first shear curves are in', state: 'pending', owner: 'writer', minutesAgo: 900 }
]);

const wre = tasksFrom('wre-revision', [
    { title: 'Read the manuscript, its 52 references and the supplement', state: 'done', owner: 'reader', minutesAgo: 2_000 },
    { title: 'Merge the proposals into one revision plan', state: 'done', owner: 'lead', minutesAgo: 2_000 },
    { title: 'Rewrite the paragraphs that list instead of argue', state: 'done', owner: 'editor', minutesAgo: 2_000 },
    { title: 'Check every claim against the data', state: 'done', owner: 'reviewer', minutesAgo: 2_000 },
    { title: 'Re-render the figures from the original data', state: 'done', owner: 'figures', minutesAgo: 2_000 },
    { title: 'Check all 52 references against the sentences citing them', state: 'done', owner: 'citations', minutesAgo: 2_000 },
    { title: 'Cite the supplement for the mixed-dumbbell energy', state: 'done', owner: 'writer', minutesAgo: 600, by: 'citations' },
    { title: 'Apply the accepted proposals to the .tex sources', state: 'done', owner: 'writer', minutesAgo: 2_000 },
    { title: 'Get your approval for the revised manuscript', state: 'active', owner: 'lead', minutesAgo: 38, by: 'writer' }
]);

const tasks = [...ptm, ...hea, ...wre];

const LIVE: Record<string, TaskEvent[]> = {
    'ptm-thermal': [
        { kind: 'move', pipelineId: 'ptm-thermal', taskId: 'ptm-thermal:t14', state: 'done', ownerId: 'ptm-thermal:analyst', note: '' },
        { kind: 'add', task: { id: 'ptm-thermal:t23', pipelineId: 'ptm-thermal', title: 'Classify the 0.85 Tm snapshots as they are written', state: 'active', ownerId: 'ptm-thermal:analyst', addedById: 'ptm-thermal:analyst', addedAt: ago(0), note: '' } },
        { kind: 'move', pipelineId: 'ptm-thermal', taskId: 'ptm-thermal:t18', state: 'pending', ownerId: 'ptm-thermal:exp-1', note: '' },
        { kind: 'move', pipelineId: 'ptm-thermal', taskId: 'ptm-thermal:t19', state: 'active', ownerId: 'ptm-thermal:method', note: '' },
        { kind: 'add', task: { id: 'ptm-thermal:t24', pipelineId: 'ptm-thermal', title: 'Check figure 1 at single-column width for the supplement', state: 'pending', ownerId: 'ptm-thermal:figures', addedById: 'ptm-thermal:figures', addedAt: ago(0), note: '' } }
    ]
};

export const tasksOf = (pipelineId: string): PipelineTask[] => tasks.filter((task) => task.pipelineId === pipelineId);

export const taskEventsOf = (pipelineId: string): TaskEvent[] => LIVE[pipelineId] ?? [];
