import { agentsOf } from '@/mock/agents';
import { draftOf } from '@/mock/drafts';
import { questions } from '@/mock/literature';
import { pipelineById } from '@/mock/pipelines';
import { reviewItems } from '@/mock/reviews';
import { AGENT_STATUS_LABEL, AGENT_STATUS_TONE, KIND_LABEL } from '@/modules/pipelines/utils/labels';
import { StatusTone } from '@/shared/components/StatusText';
import { relative } from '@/shared/utils/format';

export interface Palette{
    deep: string;
    mid: string;
    light: string;
    streak: string;
}

export interface PreviewAgent{
    name: string;
    status: string;
    tone: StatusTone;
}

export type SpotlightPreview =
    | { kind: 'page'; front: string; back: string }
    | { kind: 'figure'; src: string }
    | { kind: 'question'; text: string; sources: number; coverage: number }
    | { kind: 'agents'; agents: PreviewAgent[] };

export interface Spotlight{
    id: string;
    title: string;
    meta: string;
    action: string;
    to: string;
    palette: Palette;
    preview: SpotlightPreview;
}

const PALETTES: Record<string, Palette> = {
    'ptm-thermal': { deep: '#081236', mid: '#1c3aa8', light: '#5d86ff', streak: '#f3b5ff' },
    'hea-cryo': { deep: '#2a0d03', mid: '#a83a0c', light: '#ff9a4d', streak: '#ffe0b8' },
    'wre-revision': { deep: '#03211a', mid: '#0b6a50', light: '#3fd0a2', streak: '#d2fff0' },
    'gb-diffusion': { deep: '#260a24', mid: '#86277a', light: '#f07fd9', streak: '#ffd6f5' },
    start: { deep: '#0d0f18', mid: '#2a2f4a', light: '#7c83b8', streak: '#d9dcff' }
};

const AGENTS_SHOWN = 4;
const LIVE_PIPELINE = 'gb-diffusion';

const metaOf = (pipelineId: string, detail: string): string => {
    const pipeline = pipelineById(pipelineId);

    return pipeline === undefined ? detail : `${KIND_LABEL[pipeline.kind]} · ${detail}`;
};

const waiting: Spotlight[] = reviewItems.filter((item) => item.state === 'waiting').map((item) => {
    const question = questions.find((entry) => entry.pipelineId === item.pipelineId && entry.isChosen);
    const figure: SpotlightPreview = { kind: 'figure', src: `/figures/${draftOf(item.pipelineId)?.figures[0]?.id}.svg` };
    const previews: Record<string, SpotlightPreview> = {
        paper: figure,
        figure,
        claim: figure,
        question: { kind: 'question', text: question?.text ?? item.title, sources: question?.dossier.sources.length ?? 0, coverage: question?.dossier.coverage ?? 0 }
    };

    return {
        id: item.id,
        title: item.title,
        meta: metaOf(item.pipelineId, `waiting for you · ${relative(item.requestedAt)}`),
        action: 'Review',
        to: `/pipelines/${item.pipelineId}?tab=review`,
        palette: PALETTES[item.pipelineId],
        preview: previews[item.kind]
    };
});

const live: Spotlight = {
    id: LIVE_PIPELINE,
    title: pipelineById(LIVE_PIPELINE)?.title ?? '',
    meta: metaOf(LIVE_PIPELINE, `${agentsOf(LIVE_PIPELINE).filter((agent) => agent.status === 'working').length} agents surveying now`),
    action: 'Watch the fleet',
    to: `/pipelines/${LIVE_PIPELINE}`,
    palette: PALETTES[LIVE_PIPELINE],
    preview: {
        kind: 'agents',
        agents: agentsOf(LIVE_PIPELINE).slice(0, AGENTS_SHOWN).map((agent) => ({ name: agent.name, status: AGENT_STATUS_LABEL[agent.status], tone: AGENT_STATUS_TONE[agent.status] }))
    }
};

const start: Spotlight = {
    id: 'start',
    title: 'What has nobody answered in your field yet?',
    meta: 'Give a few papers that describe the area and the fleet goes looking',
    action: 'Start a pipeline',
    to: '/pipelines/new',
    palette: PALETTES.start,
    preview: { kind: 'page', front: '/templates/arxiv-1.jpg', back: '/templates/arxiv-2.jpg' }
};

export const spotlights: Spotlight[] = [...waiting, live, start];
