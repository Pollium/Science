import { HOT, pairOf } from '@/modules/clusters/utils/usage';
import { STATUS_LABEL, STATUS_TONE, stageLabel } from '@/modules/pipelines/utils/labels';
import Meter from '@/shared/components/Meter';
import StatusText from '@/shared/components/StatusText';
import { elapsed } from '@/shared/utils/format';
import { Workload } from '@science/contracts/clusters/domain';
import { Link } from 'react-router-dom';

export const COLUMNS = 'md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_7rem]';

const WorkloadRow = ({ workload }: { workload: Workload }) => (
    <li>
        <Link to={`/pipelines/${workload.pipelineId}`} className={`grid h-10 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 px-4 text-[13px] transition-colors hover:bg-hover sm:px-6 ${COLUMNS}`}>
            <span className='flex min-w-0 items-baseline gap-2 ps-4'>
                <span className='truncate text-foreground/80'>{workload.title}</span>
                {workload.stage === null ? null : <span className='shrink-0 text-[12px] text-faint'>{stageLabel(workload.kind, workload.stage)}</span>}
            </span>
            <span className='hidden truncate text-[12.5px] text-muted md:block'>
                {workload.activity === null ? 'No agent is working' : <><span className='text-foreground/80'>{workload.activity.agent}</span> {workload.activity.task}</>}
            </span>
            <span className='hidden items-center gap-2 md:flex'>
                {workload.memoryUsedGb === null ? null : <span className='w-20 shrink-0'><Meter value={workload.memoryUsedGb / workload.memoryGb} label={`${workload.title} memory`} warnAt={HOT} /></span>}
                <span className='truncate text-[12px] text-faint tabular-nums'>{workload.memoryUsedGb === null ? `up to ${workload.memoryGb} GB` : pairOf(workload.memoryUsedGb, workload.memoryGb)}</span>
            </span>
            <span className='hidden truncate text-[12px] text-faint tabular-nums md:block'>{workload.cpuLimit} cores · {elapsed(workload.startedAt)}</span>
            <span className='whitespace-nowrap text-right text-[12.5px]'><StatusText tone={STATUS_TONE[workload.status]}>{STATUS_LABEL[workload.status]}</StatusText></span>
        </Link>
    </li>
);

export default WorkloadRow;
