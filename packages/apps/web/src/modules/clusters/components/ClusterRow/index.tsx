import Gauge from '@/modules/clusters/components/Gauge';
import MemorySplit from '@/modules/clusters/components/MemorySplit';
import WorkloadRow, { COLUMNS } from '@/modules/clusters/components/WorkloadRow';
import { gpuList } from '@/modules/clusters/utils/facts';
import { STATUS_TONE, STATUS_WORD } from '@/modules/clusters/utils/status';
import { HOT, amountOf, pairOf } from '@/modules/clusters/utils/usage';
import Meter from '@/shared/components/Meter';
import StatusText from '@/shared/components/StatusText';
import { elapsed } from '@/shared/utils/format';
import { Cluster } from '@science/contracts/clusters/domain';

const PERCENT = 100;

const ClusterRow = ({ cluster }: { cluster: Cluster }) => {
    const isOffline = cluster.status === 'offline';

    return (
        <li className='border-b border-line last:border-b-0'>
            <div className={`grid h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 px-4 sm:px-6 ${COLUMNS}`}>
                <span className='flex min-w-0 items-baseline gap-2'>
                    <span className='truncate text-[13.5px] font-medium text-foreground'>{cluster.name}</span>
                    <span className='hidden truncate text-[12.5px] text-faint lg:inline'>{cluster.osVersion} · {cluster.cores} cores · {cluster.gpus.length === 0 ? 'no GPU' : gpuList(cluster.gpus)}</span>
                </span>
                {isOffline ? <span className='hidden md:block' /> : (
                    <Gauge label='CPU' value={`${Math.round(cluster.load * PERCENT)}%`}>
                        <Meter value={cluster.load} label={`${cluster.name} load`} warnAt={HOT} />
                    </Gauge>
                )}
                <Gauge label='Memory' value={cluster.memoryUsedGb === null ? amountOf(cluster.memoryGb) : pairOf(cluster.memoryUsedGb, cluster.memoryGb)}>
                    {cluster.memoryUsedGb === null ? <Meter value={0} label={`${cluster.name} memory`} /> : <MemorySplit cluster={cluster} />}
                </Gauge>
                <Gauge label='Disk' value={cluster.diskUsedGb === null ? amountOf(cluster.diskGb) : pairOf(cluster.diskUsedGb, cluster.diskGb)}>
                    <Meter value={cluster.diskUsedGb === null ? 0 : cluster.diskUsedGb / cluster.diskGb} label={`${cluster.name} disk`} warnAt={HOT} />
                </Gauge>
                <span className='whitespace-nowrap text-right text-[12.5px]'>
                    <StatusText tone={STATUS_TONE[cluster.status]}>{isOffline ? `${STATUS_WORD.offline} ${elapsed(cluster.lastSeenAt)}` : STATUS_WORD[cluster.status]}</StatusText>
                </span>
            </div>
            {cluster.workloads.length === 0 ? null : (
                <ul className='pb-2'>
                    {cluster.workloads.map((workload) => <WorkloadRow key={workload.workspaceId} workload={workload} />)}
                </ul>
            )}
        </li>
    );
};

export default ClusterRow;
