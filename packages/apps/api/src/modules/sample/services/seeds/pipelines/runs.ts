import PipelineModel from '@/modules/pipelines/models/Pipeline';
import { StagePosition } from '@/modules/pipelines/services/stages';
import { agoFrom } from '@/modules/sample/services/seeds/pipelines/clock';
import { sampleId } from '@/modules/sample/services/sample-id';
import { Checkpoints, ImportedProject, Limits, PipelineKind, PipelineStatus, Spend } from '@science/contracts/pipelines/domain';

interface Run{
    id: string;
    kind: PipelineKind;
    title: string;
    question: string;
    area: string;
    status: PipelineStatus;
    stage: StagePosition;
    lanes: string[];
    templateId: string;
    clusterId: string;
    workspaceId: string;
    spend: Spend;
    project: ImportedProject | null;
    createdMinutes: number;
    updatedMinutes: number;
}

const HEADLINES: Record<string, string> = {
    'ptm-thermal': 'Do classifiers keep a stacking fault visible near melting?',
    'hea-cryo': 'Does short-range order raise the twinning stress of CrMnFeCoNi at 77 K?'
};

const HOUR = 60;
const DAY = 24 * HOUR;
const LIMITS: Limits = { tokens: null, spendUsd: 400, gpuHours: 300 };
const CHECKS: Checkpoints = { question: true, everyFigure: false, draft: true };
const REVISION_PROJECT: ImportedProject = {
    name: 'revision',
    mainFile: 'paper/main.tex',
    files: ['paper/main.tex', 'paper/references.bib', 'paper/sections/abstract.tex', 'paper/sections/introduction.tex', 'paper/sections/methods.tex', 'paper/sections/results.tex', 'figures/fig3.pdf']
};

const RUNS: Run[] = [
    {
        id: 'ptm-thermal',
        kind: 'methods',
        title: 'Telling stacking faults from fcc near the melting point',
        question: 'Do structure classifiers that hold up for bulk fcc near melting keep the hcp layers of a stacking fault distinguishable, without averaging over time or neighbours?',
        area: 'Atomistic simulation · structure identification',
        status: 'running',
        stage: 'run',
        lanes: ['', 'Literature', 'Plan', 'Benchmarks', 'Paper'],
        templateId: 'arxiv',
        clusterId: 'ws-office',
        workspaceId: 'ws-ptm',
        spend: { tokens: 18_400_000, costUsd: 212.4, computeHours: 61 },
        project: null,
        createdMinutes: 52 * HOUR,
        updatedMinutes: 2
    },
    {
        id: 'hea-cryo',
        kind: 'frontier',
        title: 'Short-range order and twinning in CrMnFeCoNi at 77 K',
        question: 'Does chemical short-range order raise the critical twinning stress of CrMnFeCoNi at 77 K, or does it only move the sites where twins nucleate?',
        area: 'High-entropy alloys · deformation twinning',
        status: 'waiting',
        stage: 'gap',
        lanes: ['', 'Literature', 'Question', 'Plan', 'Run and write'],
        templateId: 'arxiv',
        clusterId: 'hpc-lab',
        workspaceId: 'ws-hea',
        spend: { tokens: 6_100_000, costUsd: 71.9, computeHours: 0 },
        project: null,
        createdMinutes: 9 * HOUR,
        updatedMinutes: 14
    },
    {
        id: 'wre-revision',
        kind: 'revision',
        title: 'Rhenium transport in tungsten cascades with a machine-learned potential',
        question: 'Imported manuscript, 14 pages. Make the argument, the prose and the figures meet the standard of Physical Review Materials.',
        area: 'Fusion materials · radiation damage',
        status: 'review',
        stage: 'review',
        lanes: ['', 'Read', 'Plan', 'Critique', 'Apply'],
        templateId: 'revtex',
        clusterId: 'ws-office',
        workspaceId: 'ws-wre',
        spend: { tokens: 9_800_000, costUsd: 118.2, computeHours: 7 },
        project: REVISION_PROJECT,
        createdMinutes: 30 * HOUR,
        updatedMinutes: 38
    },
    {
        id: 'gb-diffusion',
        kind: 'frontier',
        title: 'Grain-boundary self-diffusion in Ni across the roughening transition',
        question: 'Still being formed. The surveyors are mapping what is known about diffusion along symmetric tilt boundaries above their structural transitions.',
        area: 'Interfaces · diffusion',
        status: 'running',
        stage: 'survey',
        lanes: ['', 'Literature', 'Question'],
        templateId: 'arxiv',
        clusterId: 'hpc-lab',
        workspaceId: 'ws-gb',
        spend: { tokens: 2_300_000, costUsd: 24.6, computeHours: 0 },
        project: null,
        createdMinutes: 95,
        updatedMinutes: 1
    },
    {
        id: 'mlip-uq',
        kind: 'methods',
        title: 'Calibrated force uncertainty for equivariant potentials without ensembles',
        question: 'Can a single equivariant network report force uncertainties as well calibrated as a five-member ensemble, at the cost of one model?',
        area: 'Machine-learned interatomic potentials',
        status: 'done',
        stage: 'complete',
        lanes: ['', 'Run', 'Lead', 'Paper'],
        templateId: 'arxiv',
        clusterId: 'win-lab',
        workspaceId: 'ws-mlip',
        spend: { tokens: 31_700_000, costUsd: 366.0, computeHours: 140 },
        project: null,
        createdMinutes: 11 * DAY,
        updatedMinutes: 2 * DAY
    }
];

export const seedRuns = async (labId: string, now: Date): Promise<void> => {
    await PipelineModel.save(RUNS.map((run) => PipelineModel.create({
        id: sampleId(labId, `pipeline:${run.id}`),
        labId,
        kind: run.kind,
        title: run.title,
        headline: HEADLINES[run.id] ?? '',
        question: run.question,
        area: run.area,
        status: run.status,
        pausedFrom: null,
        stage: run.stage,
        lanes: run.lanes,
        templateId: run.templateId,
        clusterId: sampleId(labId, `cluster:${run.clusterId}`),
        gatewayId: sampleId(labId, 'gateway:pollium'),
        workspaceId: sampleId(labId, `workspace:${run.workspaceId}`),
        tokens: run.spend.tokens,
        costUsd: run.spend.costUsd,
        computeHours: run.spend.computeHours,
        limits: LIMITS,
        checks: CHECKS,
        project: run.project,
        createdAt: agoFrom(now, run.createdMinutes),
        updatedAt: agoFrom(now, run.updatedMinutes)
    })));
};
