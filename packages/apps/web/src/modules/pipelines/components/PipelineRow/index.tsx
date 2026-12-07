import StageTrack from '@/modules/pipelines/components/StageTrack';
import StatusText from '@/shared/components/StatusText';
import { STATUS_LABEL, STATUS_TONE } from '@/modules/pipelines/utils/labels';
import { lasted } from '@/shared/utils/format';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { Link } from 'react-router-dom';

const endOf = ({ status, updatedAt }: Pipeline): string => status === 'done' ? updatedAt : new Date().toISOString();

const PipelineRow = ({ pipeline }: { pipeline: Pipeline }) => (
    <Link to={`/pipelines/${pipeline.id}`} className='@container flex h-11 items-center gap-3 border-b border-line px-4 transition-colors last:border-b-0 hover:bg-hover'>
        <span className='min-w-0 flex-1 truncate text-[13px] text-foreground'>{pipeline.title}</span>
        <span className='hidden @3xl:flex'><StageTrack kind={pipeline.kind} stages={pipeline.stages} tone={STATUS_TONE[pipeline.status]} isCompact /></span>
        <span className='w-[4.5rem] shrink-0 text-[12px]'><StatusText tone={STATUS_TONE[pipeline.status]}>{STATUS_LABEL[pipeline.status]}</StatusText></span>
        <span title='Time since it started' className='hidden w-8 shrink-0 text-right text-[12px] text-faint tabular-nums @md:block'>{lasted(pipeline.createdAt, endOf(pipeline))}</span>
    </Link>
);

export default PipelineRow;
