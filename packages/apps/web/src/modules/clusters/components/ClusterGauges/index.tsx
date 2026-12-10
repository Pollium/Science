import Gauge from '@/modules/clusters/components/Gauge';
import MemorySplit from '@/modules/clusters/components/MemorySplit';
import { STATUS_TONE, STATUS_WORD } from '@/modules/clusters/utils/status';
import { HOT, memoryLabel, usageLabel } from '@/modules/clusters/utils/usage';
import Meter from '@/shared/components/Meter';
import StatusText from '@/shared/components/StatusText';
import { elapsed } from '@/shared/utils/format';
import { Cluster } from '@science/contracts/clusters/domain';

const PERCENT = 100;

const ClusterGauges = ({ cluster }: { cluster: Cluster }) => {
    const isOffline = cluster.status === 'offline';

    return (
        <>
            {isOffline ? <span className='hidden md:block' /> : (
                <Gauge label='CPU' value={`${Math.round(cluster.load * PERCENT)}%`}>
                    <Meter value={cluster.load} label={`${cluster.name} load`} warnAt={HOT} />
                </Gauge>
            )}
            <Gauge label='Memory' value={memoryLabel(cluster)}>
                {cluster.memoryUsedGb === null ? <Meter value={0} label={`${cluster.name} memory`} /> : <MemorySplit cluster={cluster} />}
            </Gauge>
            <Gauge label='Disk' value={usageLabel(cluster.diskUsedGb, cluster.diskGb)}>
                <Meter value={cluster.diskUsedGb === null ? 0 : cluster.diskUsedGb / cluster.diskGb} label={`${cluster.name} disk`} warnAt={HOT} />
            </Gauge>
            <span className='whitespace-nowrap text-right text-[12.5px]'>
                <StatusText tone={STATUS_TONE[cluster.status]}>{isOffline ? `${STATUS_WORD.offline} ${elapsed(cluster.lastSeenAt)}` : STATUS_WORD[cluster.status]}</StatusText>
            </span>
        </>
    );
};

export default ClusterGauges;
