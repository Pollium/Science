import { agentsOf } from '@/mock/agents';
import { foundFor } from '@/mock/literature';
import { messagesOf } from '@/mock/messages';
import { reviewsOf } from '@/mock/reviews';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { BookOpen, ClipboardCheck, FileText, LucideIcon, MessagesSquare, Network, SquareTerminal } from 'lucide-react';

export type PipelineTab = 'fleet' | 'workspace' | 'paper' | 'literature' | 'discussion' | 'review';

export interface PipelineSection{
    id: PipelineTab;
    label: string;
    icon: LucideIcon;
    count: number;
}

const TABS: PipelineTab[] = ['fleet', 'workspace', 'paper', 'literature', 'discussion', 'review'];

export const isPipelineTab = (value: string | null): value is PipelineTab => TABS.some((tab) => tab === value);

export const tabOf = (search: string): PipelineTab => {
    const requested = new URLSearchParams(search).get('tab');

    return isPipelineTab(requested) ? requested : 'fleet';
};

export const tabLink = (pipelineId: string, tab: PipelineTab): string => tab === 'fleet' ? `/pipelines/${pipelineId}` : `/pipelines/${pipelineId}?tab=${tab}`;

export const sectionsOf = (pipeline: Pipeline): PipelineSection[] => [
    { id: 'fleet', label: 'Fleet', icon: Network, count: agentsOf(pipeline.id).length },
    { id: 'workspace', label: 'Workspace', icon: SquareTerminal, count: 0 },
    { id: 'paper', label: 'Paper', icon: FileText, count: 0 },
    { id: 'literature', label: 'Literature', icon: BookOpen, count: pipeline.seedIds.length + foundFor(pipeline.id).length },
    { id: 'discussion', label: 'Discussion', icon: MessagesSquare, count: messagesOf(pipeline.id).length },
    { id: 'review', label: 'Review', icon: ClipboardCheck, count: reviewsOf(pipeline.id).filter((item) => item.state === 'waiting').length }
];
