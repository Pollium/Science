import { StatusTone } from '@/shared/components/StatusText';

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
    | { kind: 'agents'; agents: PreviewAgent[] }
    | { kind: 'question'; text: string; sources: number; coverage: number }
    | { kind: 'screen'; src: string; command: string }
    | { kind: 'page'; front: string; back: string }
    | { kind: 'rewrite'; before: string; after: string };

export interface Spotlight{
    id: string;
    title: string;
    action: string;
    to: string;
    palette: Palette;
    preview: SpotlightPreview;
}

export const spotlights: Spotlight[] = [
    {
        id: 'fleet',
        title: 'Watch a fleet of agents argue its way to an answer',
        action: 'See a fleet at work',
        to: '/pipelines/ptm-thermal',
        palette: { deep: '#081236', mid: '#1c3aa8', light: '#5d86ff', streak: '#f3b5ff' },
        preview: {
            kind: 'agents',
            agents: [
                { name: 'Lead', status: 'Working', tone: 'live' },
                { name: 'Novelty check', status: 'Done', tone: 'done' },
                { name: 'Reviewer 2', status: 'Objecting', tone: 'stop' },
                { name: 'Writer', status: 'Working', tone: 'live' }
            ]
        }
    },
    {
        id: 'novelty',
        title: 'Every question proven open before compute is spent',
        action: 'Start from your papers',
        to: '/pipelines/new',
        palette: { deep: '#2a0d03', mid: '#a83a0c', light: '#ff9a4d', streak: '#ffe0b8' },
        preview: { kind: 'question', text: 'Does chemical short-range order raise the critical twinning stress of CrMnFeCoNi at 77 K, or only move where twins nucleate?', sources: 5, coverage: 0.91 }
    },
    {
        id: 'workspace',
        title: 'Runs on your own machines, in a container you can open',
        action: 'Connect a machine',
        to: '/clusters?connect=1',
        palette: { deep: '#03211a', mid: '#0b6a50', light: '#3fd0a2', streak: '#d2fff0' },
        preview: { kind: 'screen', src: '/spotlight/workspace.jpg', command: 'curl -fsSL science.pollium.io/connect | sh' }
    },
    {
        id: 'templates',
        title: "Drafted in the venue's template, arXiv by default",
        action: 'Browse templates',
        to: '/templates',
        palette: { deep: '#260a24', mid: '#86277a', light: '#f07fd9', streak: '#ffd6f5' },
        preview: { kind: 'page', front: '/templates/revtex-1.jpg', back: '/templates/revtex-2.jpg' }
    },
    {
        id: 'writing',
        title: 'Edited until the prose reads as one argument',
        action: 'Read the standard',
        to: '/settings',
        palette: { deep: '#0d0f18', mid: '#2a2f4a', light: '#7c83b8', streak: '#d9dcff' },
        preview: {
            kind: 'rewrite',
            before: 'However, there are several challenges: embrittlement, clustering, and transmutation.',
            after: 'The rhenium does not stay in solution, and the clusters it forms embrittle the metal.'
        }
    }
];
