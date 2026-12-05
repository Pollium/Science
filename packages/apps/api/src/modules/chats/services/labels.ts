import { AgentRole, AgentStatus } from '@science/contracts/agents/domain';
import { PipelineKind, PipelineStatus, StageId } from '@science/contracts/pipelines/domain';

export const KIND_LABEL: Record<PipelineKind, string> = {
    frontier: 'Frontier research',
    methods: 'Methods paper',
    revision: 'Revision'
};

export const STATUS_LABEL: Record<PipelineStatus, string> = {
    running: 'Running',
    waiting: 'Needs you',
    review: 'In review',
    paused: 'Paused',
    done: 'Done'
};

const STAGE_LABELS: Record<PipelineKind, Record<StageId, string>> = {
    frontier: { survey: 'Survey', gap: 'Open question', plan: 'Plan', run: 'Experiments', write: 'Writing', critique: 'Critique', review: 'Your review' },
    methods: { survey: 'Survey', gap: 'Baselines', plan: 'Method', run: 'Benchmarks', write: 'Writing', critique: 'Critique', review: 'Your review' },
    revision: { survey: 'Import', gap: 'Read', plan: 'Critique', run: 'Figures', write: 'Rewrite', critique: 'Check', review: 'Your review' }
};

export const stageLabel = (kind: PipelineKind, stage: StageId): string => STAGE_LABELS[kind][stage];

export const ROLE_LABEL: Record<AgentRole, string> = {
    orchestrator: 'Orchestrator',
    lead: 'Lead',
    surveyor: 'Surveyor',
    novelty: 'Novelty check',
    methodologist: 'Methodologist',
    environment: 'Environment',
    experimenter: 'Experimenter',
    analyst: 'Analyst',
    figures: 'Figures',
    writer: 'Writer',
    editor: 'Editor',
    reviewer: 'Adversarial reviewer',
    citations: 'Citation check'
};

export const AGENT_STATUS_LABEL: Record<AgentStatus, string> = {
    working: 'Working',
    waiting: 'Waiting',
    blocked: 'Objecting',
    idle: 'Idle',
    planned: 'Planned',
    done: 'Done'
};
