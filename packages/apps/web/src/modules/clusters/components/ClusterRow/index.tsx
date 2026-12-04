import Meter from '@/shared/components/Meter';
import StatusText, { StatusTone } from '@/shared/components/StatusText';
import { OS_LABEL } from '@/modules/clusters/utils/connect';
import { relative } from '@/shared/utils/format';
import { Cluster, ClusterStatus } from '@science/contracts/clusters/domain';

const TONE: Record<ClusterStatus, StatusTone> = { online: 'live', busy: 'wait', offline: 'idle' };
const STATE: Record<ClusterStatus, string> = { online: 'Online', busy: 'Busy', offline: 'Offline' };
const TERABYTE_GB = 1000;

const ClusterRow = ({ cluster }: { cluster: Cluster }) => {
    const gpus = cluster.gpus.map((gpu) => `${gpu.count}× ${gpu.model} ${gpu.memoryGb} GB`).join(', ');
    const disk = cluster.diskGb >= TERABYTE_GB ? `${cluster.diskGb / TERABYTE_GB} TB` : `${cluster.diskGb} GB`;

    return (
        <li className='grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 border-b border-line px-4 py-3.5 last:border-b-0 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_8rem_7rem]'>
            <span className='flex min-w-0 flex-col gap-0.5'>
                <span className='truncate text-[13px] text-foreground'>{cluster.name} <span className='text-faint'>{cluster.host}</span></span>
                <span className='truncate text-[12px] text-muted'>{OS_LABEL[cluster.os]} · {cluster.osVersion} · {cluster.runtime}</span>
            </span>
            <span className='hidden min-w-0 flex-col gap-0.5 text-[12px] text-muted md:flex'>
                <span className='truncate'>{cluster.cores} cores · {cluster.memoryGb} GB · {disk}</span>
                <span className='truncate'>{gpus}</span>
            </span>
            <span className='hidden flex-col gap-1.5 md:flex'>
                <Meter value={cluster.load} label={`${cluster.name} load`} />
                <span className='text-[11.5px] text-faint'>{cluster.workspaceIds.length} workspaces · {Math.round(cluster.load * 100)}%</span>
            </span>
            <span className='flex flex-col items-end gap-0.5 text-[12px]'>
                <StatusText tone={TONE[cluster.status]}>{STATE[cluster.status]}</StatusText>
                <span className='text-faint'>{cluster.status === 'offline' ? `seen ${relative(cluster.lastSeenAt)}` : 'now'}</span>
            </span>
        </li>
    );
};

export default ClusterRow;
