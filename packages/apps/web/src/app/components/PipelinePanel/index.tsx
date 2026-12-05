import SidebarPanel from '@/app/components/SidebarPanel';
import { usePipelineSections } from '@/modules/pipelines/hooks/use-pipeline-sections';
import { tabLink, tabOf } from '@/modules/pipelines/utils/tabs';
import { backOf } from '@/shared/utils/back';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { ArrowLeft } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

interface PipelinePanelProps{
    pipelineId: string;
    isActive: boolean;
}

const PipelinePanel = ({ pipelineId, isActive }: PipelinePanelProps) => {
    const { search, state } = useLocation();
    const back = backOf(state);
    const pipeline = useQuery(pipelineRoutes.read, { path: { id: pipelineId } }).data;
    const sections = usePipelineSections(pipelineId);
    const current = tabOf(search);

    return (
        <SidebarPanel name='pipeline' label={pipeline?.title ?? 'Pipeline'} isActive={isActive}>
            <Link to={back?.to ?? '/pipelines'} className='flex h-7 items-center gap-2 rounded-md px-2 text-[13px] text-muted transition-colors hover:bg-hover hover:text-foreground'>
                <ArrowLeft className='size-4 shrink-0' aria-hidden='true' />
                {back === null ? 'All pipelines' : `Back to ${back.label.toLowerCase()}`}
            </Link>
            {pipeline === null ? null : (
                <div className='flex flex-col gap-px'>
                    {sections.map((section) => {
                        const isCurrent = isActive && section.id === current;

                        return (
                            <Link
                                key={section.id}
                                to={tabLink(pipeline.id, section.id)}
                                state={state}
                                aria-current={isCurrent ? 'page' : undefined}
                                className={`flex h-7 items-center gap-2 rounded-md px-2 text-[13px] transition-colors ${isCurrent ? 'bg-pressed font-medium text-foreground' : 'text-foreground/80 hover:bg-hover'}`}
                            >
                                <section.icon className={`size-4 shrink-0 ${isCurrent ? 'text-foreground' : 'text-muted'}`} aria-hidden='true' />
                                <span className='truncate'>{section.label}</span>
                                {section.count === 0 ? null : <span className='ms-auto text-[12px] text-faint'>{section.count}</span>}
                            </Link>
                        );
                    })}
                </div>
            )}
        </SidebarPanel>
    );
};

export default PipelinePanel;
