import { BookOpen, ClipboardCheck, CodeXml, FileText, LucideIcon, Network, SquareTerminal } from 'lucide-react';

export type PipelineTab = 'fleet' | 'workspace' | 'terminals' | 'paper' | 'literature' | 'review';

export interface SectionCounts{
    agents: number;
    terminals: number;
    papers: number;
    waiting: number;
}

export interface PipelineSection{
    id: PipelineTab;
    label: string;
    icon: LucideIcon;
    count: number;
}

interface SectionMeta{
    id: PipelineTab;
    label: string;
    icon: LucideIcon;
    counted: keyof SectionCounts | null;
}

const SECTIONS: SectionMeta[] = [
    { id: 'fleet', label: 'Fleet', icon: Network, counted: 'agents' },
    { id: 'workspace', label: 'Workspace', icon: CodeXml, counted: null },
    { id: 'terminals', label: 'Terminals', icon: SquareTerminal, counted: 'terminals' },
    { id: 'paper', label: 'Paper', icon: FileText, counted: null },
    { id: 'literature', label: 'Literature', icon: BookOpen, counted: 'papers' },
    { id: 'review', label: 'Review', icon: ClipboardCheck, counted: 'waiting' }
];

export const isPipelineTab = (value: string | null): value is PipelineTab => SECTIONS.some((section) => section.id === value);

export const tabOf = (search: string): PipelineTab => {
    const requested = new URLSearchParams(search).get('tab');

    return isPipelineTab(requested) ? requested : 'fleet';
};

export const tabLink = (pipelineId: string, tab: PipelineTab): string => tab === 'fleet' ? `/pipelines/${pipelineId}` : `/pipelines/${pipelineId}?tab=${tab}`;

export const sectionLabel = (tab: PipelineTab): string => SECTIONS.find((section) => section.id === tab)?.label ?? tab;

export const sectionsOf = (counts: SectionCounts): PipelineSection[] => SECTIONS.map(({ id, label, icon, counted }) => ({ id, label, icon, count: counted === null ? 0 : counts[counted] }));
