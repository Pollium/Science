import Meter from '@/shared/components/Meter';
import StatusText, { StatusTone } from '@/shared/components/StatusText';
import { Cluster, ClusterStatus } from '@science/contracts/clusters/domain';
import { elapsed } from '@/shared/utils/format';
import { gpuList } from '@/modules/clusters/utils/facts';

const TONE: Record<ClusterStatus, StatusTone> = { online: 'live', busy: 'wait', offline: 'idle' };
const STATE: Record<ClusterStatus, string> = { online: 'Online', busy: 'Busy', offline: 'Offline' };
const PERCENT = 100;

const ClusterRow = ({ cluster }: { cluster: Cluster }) => {
    const gpus = gpuList(cluster.gpus);

    return (
        <li className='grid h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 border-b border-line px-4 last:border-b-0 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_9rem_5.5rem]'>
            <span className='truncate text-[13.5px] font-medium text-foreground'>{cluster.name}</span>
            <span className='hidden truncate text-[13px] text-muted md:block'>{gpus}</span>
            <span className='hidden items-center gap-2 md:flex'>
                <Meter value={cluster.load} label={`${cluster.name} load`} />
                <span className='w-9 shrink-0 text-right text-[12px] text-faint tabular-nums'>{Math.round(cluster.load * PERCENT)}%</span>
            </span>
            <span className='text-right text-[12.5px]'>
                <StatusText tone={TONE[cluster.status]}>{cluster.status === 'offline' ? `${STATE.offline} ${elapsed(cluster.lastSeenAt)}` : STATE[cluster.status]}</StatusText>
            </span>
        </li>
    );
};

export default ClusterRow;
