import { ago } from '@/mock/time';
import { Checkpoints, Limits, Pipeline, Stage, StageId } from '@science/contracts/pipelines/domain';

const LIMITS: Limits = { spendUsd: 400, gpuHours: 300 };
const CHECKS: Checkpoints = { question: true, everyFigure: false, draft: true };

const ORDER: StageId[] = ['survey', 'gap', 'plan', 'run', 'write', 'critique', 'review'];

const stagesAt = (active: StageId | 'complete'): Stage[] => {
    const index = active === 'complete' ? ORDER.length : ORDER.indexOf(active);

    return ORDER.map((id, position) => ({
        id,
        state: position < index ? 'done' : position === index ? 'active' : 'next'
    }));
};

export const pipelines: Pipeline[] = [
    {
        id: 'ptm-thermal',
        kind: 'methods',
        title: 'Telling stacking faults from fcc near the melting point',
        question: 'Do structure classifiers that hold up for bulk fcc near melting keep the hcp layers of a stacking fault distinguishable, without averaging over time or neighbours?',
        area: 'Atomistic simulation · structure identification',
        status: 'running',
        stages: stagesAt('run'),
        lanes: ['', 'Literature', 'Plan', 'Benchmarks', 'Paper'],
        templateId: 'arxiv',
        clusterId: 'ws-office',
        gatewayId: 'pollium',
        workspaceId: 'ws-ptm',
        seedIds: ['larsen2016', 'stukowski2012', 'ackland2006', 'lazar2015', 'chung2022'],
        spend: { tokens: 18_400_000, costUsd: 212.4, computeHours: 61 },
        limits: LIMITS,
        checks: CHECKS,
        project: null,
        createdAt: ago(60 * 52),
        updatedAt: ago(2)
    },
    {
        id: 'hea-cryo',
        kind: 'frontier',
        title: 'Short-range order and twinning in CrMnFeCoNi at 77 K',
        question: 'Does chemical short-range order raise the critical twinning stress of CrMnFeCoNi at 77 K, or does it only move the sites where twins nucleate?',
        area: 'High-entropy alloys · deformation twinning',
        status: 'waiting',
        stages: stagesAt('gap'),
        lanes: ['', 'Literature', 'Question', 'Plan', 'Run and write'],
        templateId: 'arxiv',
        clusterId: 'hpc-lab',
        gatewayId: 'pollium',
        workspaceId: 'ws-hea',
        seedIds: ['cantor2004', 'laplanche2016', 'choi2018'],
        spend: { tokens: 6_100_000, costUsd: 71.9, computeHours: 0 },
        limits: LIMITS,
        checks: CHECKS,
        project: null,
        createdAt: ago(60 * 9),
        updatedAt: ago(14)
    },
    {
        id: 'wre-revision',
        kind: 'revision',
        title: 'Rhenium transport in tungsten cascades with a machine-learned potential',
        question: 'Imported manuscript, 14 pages. Make the argument, the prose and the figures meet the standard of Physical Review Materials.',
        area: 'Fusion materials · radiation damage',
        status: 'review',
        stages: stagesAt('review'),
        lanes: ['', 'Read', 'Plan', 'Critique', 'Apply'],
        templateId: 'revtex',
        clusterId: 'ws-office',
        gatewayId: 'pollium',
        workspaceId: 'ws-wre',
        seedIds: ['byggmastar2019', 'thompson2015', 'bartok2010'],
        spend: { tokens: 9_800_000, costUsd: 118.2, computeHours: 7 },
        limits: LIMITS,
        checks: CHECKS,
        project: { name: 'revision', files: ['paper/main.tex', 'paper/references.bib', 'paper/sections/abstract.tex', 'paper/sections/introduction.tex', 'paper/sections/methods.tex', 'paper/sections/results.tex', 'figures/fig3.pdf'] },
        createdAt: ago(60 * 30),
        updatedAt: ago(38)
    },
    {
        id: 'gb-diffusion',
        kind: 'frontier',
        title: 'Grain-boundary self-diffusion in Ni across the roughening transition',
        question: 'Still being formed. The surveyors are mapping what is known about diffusion along symmetric tilt boundaries above their structural transitions.',
        area: 'Interfaces · diffusion',
        status: 'running',
        stages: stagesAt('survey'),
        lanes: ['', 'Literature', 'Question'],
        templateId: 'arxiv',
        clusterId: 'hpc-lab',
        gatewayId: 'pollium',
        workspaceId: 'ws-gb',
        seedIds: ['olmsted2009', 'frolov2013', 'suzuki2005'],
        spend: { tokens: 2_300_000, costUsd: 24.6, computeHours: 0 },
        limits: LIMITS,
        checks: CHECKS,
        project: null,
        createdAt: ago(95),
        updatedAt: ago(1)
    },
    {
        id: 'mlip-uq',
        kind: 'methods',
        title: 'Calibrated force uncertainty for equivariant potentials without ensembles',
        question: 'Can a single equivariant network report force uncertainties as well calibrated as a five-member ensemble, at the cost of one model?',
        area: 'Machine-learned interatomic potentials',
        status: 'done',
        stages: stagesAt('complete'),
        lanes: ['', 'Run', 'Lead', 'Paper'],
        templateId: 'arxiv',
        clusterId: 'win-lab',
        gatewayId: 'pollium',
        workspaceId: 'ws-mlip',
        seedIds: ['batzner2022', 'musaelian2023', 'batatia2022'],
        spend: { tokens: 31_700_000, costUsd: 366.0, computeHours: 140 },
        limits: LIMITS,
        checks: CHECKS,
        project: null,
        createdAt: ago(60 * 24 * 11),
        updatedAt: ago(60 * 24 * 2)
    }
];

export const pipelineById = (id: string): Pipeline | undefined => pipelines.find((pipeline) => pipeline.id === id);
