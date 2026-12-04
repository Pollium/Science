import { AgentRole, AgentStatus, MessageKind } from '@science/contracts/agents/domain';
import { PipelineKind, PipelineStatus, StageId } from '@science/contracts/pipelines/domain';
import { DotTone } from '@/shared/components/StatusDot';
import { BookOpenText, Boxes, BrainCircuit, ChartScatter, ChartSpline, FileSearch, FlaskConical, Library, LucideIcon, PenLine, Quote, ScanSearch, Sparkles, Swords, Wrench } from 'lucide-react';

export const KIND_LABEL: Record<PipelineKind, string> = {
    frontier: 'Frontier research',
    methods: 'Methods paper',
    revision: 'Revision'
};

export const KIND_ICON: Record<PipelineKind, LucideIcon> = {
    frontier: Sparkles,
    methods: Boxes,
    revision: FileSearch
};

export const STATUS_LABEL: Record<PipelineStatus, string> = {
    running: 'Running',
    waiting: 'Needs you',
    review: 'In review',
    paused: 'Paused',
    done: 'Done'
};

export const STATUS_TONE: Record<PipelineStatus, DotTone> = {
    running: 'live',
    waiting: 'wait',
    review: 'wait',
    paused: 'idle',
    done: 'done'
};

const STAGE_LABELS: Record<PipelineKind, Record<StageId, string>> = {
    frontier: { survey: 'Survey', gap: 'Open question', plan: 'Plan', run: 'Experiments', write: 'Writing', critique: 'Critique', review: 'Your review' },
    methods: { survey: 'Survey', gap: 'Baselines', plan: 'Method', run: 'Benchmarks', write: 'Writing', critique: 'Critique', review: 'Your review' },
    revision: { survey: 'Import', gap: 'Read', plan: 'Critique', run: 'Figures', write: 'Rewrite', critique: 'Check', review: 'Your review' }
};

export const stageLabel = (kind: PipelineKind, stage: StageId): string => STAGE_LABELS[kind][stage];

export const ROLE_LABEL: Record<AgentRole, string> = {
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

export const ROLE_DUTY: Record<AgentRole, string> = {
    lead: 'Holds the question, splits the work and decides when a result is good enough to write.',
    surveyor: 'Reads the seed papers and follows their citations backwards and forwards.',
    novelty: 'Searches the web and preprint servers until it can show nobody has answered the question.',
    methodologist: 'Turns the question into a plan that a referee could not wave away.',
    environment: 'Finds and installs every tool the plan needs inside the workspace, and pins the versions.',
    experimenter: 'Runs simulations, code and benchmarks on the connected cluster.',
    analyst: 'Turns raw output into numbers with honest uncertainty.',
    figures: 'Draws publication figures from data with the figure standard and its checks.',
    writer: 'Writes the paper as one argument in the chosen template.',
    editor: 'Rewrites prose against the writing standard until it reads as a story.',
    reviewer: 'Argues against every claim the way the harshest referee would.',
    citations: 'Resolves every reference and checks it says what the sentence claims.'
};

export const ROLE_ICON: Record<AgentRole, LucideIcon> = {
    lead: BrainCircuit,
    surveyor: Library,
    novelty: ScanSearch,
    methodologist: BookOpenText,
    environment: Wrench,
    experimenter: FlaskConical,
    analyst: ChartScatter,
    figures: ChartSpline,
    writer: PenLine,
    editor: PenLine,
    reviewer: Swords,
    citations: Quote
};

export const AGENT_STATUS_LABEL: Record<AgentStatus, string> = {
    working: 'Working',
    waiting: 'Waiting',
    blocked: 'Objecting',
    idle: 'Idle',
    planned: 'Planned',
    done: 'Done'
};

export const AGENT_STATUS_TONE: Record<AgentStatus, DotTone> = {
    working: 'live',
    waiting: 'wait',
    blocked: 'stop',
    idle: 'idle',
    planned: 'idle',
    done: 'done'
};

export const MESSAGE_LABEL: Record<MessageKind, string> = {
    finding: 'Finding',
    question: 'Question',
    objection: 'Objection',
    handoff: 'Hand-off',
    artifact: 'Artifact'
};
