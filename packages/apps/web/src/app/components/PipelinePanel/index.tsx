import SidebarPanel from '@/app/components/SidebarPanel';
import { pipelineById } from '@/mock/pipelines';
import { sectionsOf, tabLink, tabOf } from '@/modules/pipelines/utils/tabs';
import { ArrowLeft } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

interface PipelinePanelProps{
    pipelineId: string;
    isActive: boolean;
}

const PipelinePanel = ({ pipelineId, isActive }: PipelinePanelProps) => {
    const { search } = useLocation();
    const pipeline = pipelineById(pipelineId);
    const current = tabOf(search);

    return (
        <SidebarPanel name='pipeline' label={pipeline?.title ?? 'Pipeline'} isActive={isActive}>
            <Link to='/pipelines' className='flex h-7 items-center gap-2 rounded-md px-2 text-[13px] text-muted transition-colors hover:bg-hover hover:text-foreground'>
                <ArrowLeft className='size-4 shrink-0' aria-hidden='true' />
                All pipelines
            </Link>
            {pipeline === undefined ? null : (
                <div className='flex flex-col gap-px'>
                    {sectionsOf(pipeline).map((section) => {
                        const isCurrent = isActive && section.id === current;

                        return (
                            <Link
                                key={section.id}
                                to={tabLink(pipeline.id, section.id)}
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
