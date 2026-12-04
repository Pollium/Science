import KindChip from '@/modules/pipelines/components/KindChip';
import StageTrack from '@/modules/pipelines/components/StageTrack';
import StatusDot from '@/shared/components/StatusDot';
import { agentsOf } from '@/mock/agents';
import { STATUS_LABEL, STATUS_TONE } from '@/modules/pipelines/utils/labels';
import { relative } from '@/shared/utils/format';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { Link } from 'react-router-dom';

const PipelineRow = ({ pipeline }: { pipeline: Pipeline }) => {
    const fleet = agentsOf(pipeline.id);
    const working = fleet.filter((agent) => agent.status === 'working').length;

    return (
        <Link to={`/pipelines/${pipeline.id}`} className='@container flex min-h-14 items-center gap-3 border-b border-line px-4 py-2.5 transition-colors last:border-b-0 hover:bg-hover'>
            <span className='grid size-4 shrink-0 place-items-center' aria-hidden='true'>
                <span className='size-2.5 rounded-[3px]' style={{ backgroundColor: pipeline.color }} />
            </span>
            <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
                <span className='truncate text-[13px] text-foreground'>{pipeline.title}</span>
                <span className='truncate text-[12px] text-muted'>{pipeline.area}</span>
            </span>
            <span className='hidden @4xl:flex'><KindChip kind={pipeline.kind} /></span>
            <span className='hidden @2xl:flex'><StageTrack kind={pipeline.kind} stages={pipeline.stages} isCompact /></span>
            <span className='hidden w-[5.5rem] items-center gap-1.5 text-[12px] text-muted @lg:flex'>
                <StatusDot tone={STATUS_TONE[pipeline.status]} isPulsing={pipeline.status === 'running'} />
                {STATUS_LABEL[pipeline.status]}
            </span>
            <span className='hidden w-[4.5rem] text-right text-[12px] text-muted tabular-nums @3xl:block'>{working === 0 ? `${fleet.length} agents` : `${working} of ${fleet.length}`}</span>
            <span className='w-[5.5rem] shrink-0 text-right text-[12px] text-faint'>{relative(pipeline.updatedAt)}</span>
        </Link>
    );
};

export default PipelineRow;
