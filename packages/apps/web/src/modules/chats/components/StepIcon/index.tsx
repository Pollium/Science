import { ChatTool, WorkStep } from '@science/contracts/chats/domain';
import { Brain, LayoutTemplate, LucideIcon, MessageSquareText, Search, Server, Workflow } from 'lucide-react';
import { createElement } from 'react';

interface StepIconProps{
    entry: WorkStep | null;
    className: string;
}

const BY_TOOL: Record<ChatTool, LucideIcon> = {
    literature_search: Search,
    pipelines_list: Workflow,
    pipeline_read: Workflow,
    clusters_list: Server,
    templates_list: LayoutTemplate
};

const iconOf = (entry: WorkStep | null): LucideIcon => {
    if(entry === null) return Brain;
    if(entry.kind === 'note') return MessageSquareText;

    return entry.activities[0] === undefined ? Brain : BY_TOOL[entry.activities[0].tool];
};

const StepIcon = ({ entry, className }: StepIconProps) => createElement(iconOf(entry), { className, 'aria-hidden': true });

export default StepIcon;
