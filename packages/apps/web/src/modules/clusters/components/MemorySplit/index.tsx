import { scienceMemoryOf } from '@/modules/clusters/utils/usage';
import { Cluster } from '@science/contracts/clusters/domain';

const SHADES = ['bg-foreground/55', 'bg-foreground/40', 'bg-foreground/28'];
const PERCENT = 100;

const widthOf = (gb: number, total: number) => ({ width: `${Math.max(0, gb) / total * PERCENT}%` });

const MemorySplit = ({ cluster }: { cluster: Cluster }) => {
    const used = cluster.memoryUsedGb ?? 0;
    const outside = Math.max(0, used - scienceMemoryOf(cluster));

    return (
        <span role='meter' aria-label={`${cluster.name} memory`} aria-valuemin={0} aria-valuemax={cluster.memoryGb} aria-valuenow={used} className='flex h-1 w-full gap-[2px] overflow-hidden rounded-full'>
            {cluster.workloads.map((workload, index) => workload.memoryUsedGb === null ? null : <span key={workload.workspaceId} title={`${workload.title}, ${Math.round(workload.memoryUsedGb)} GB`} className={`h-full ${SHADES[index % SHADES.length]}`} style={widthOf(workload.memoryUsedGb, cluster.memoryGb)} />)}
            {outside === 0 ? null : <span title={`Outside Science, ${Math.round(outside)} GB`} className='h-full bg-foreground/15' style={widthOf(outside, cluster.memoryGb)} />}
            <span className='h-full flex-1 bg-pressed' />
        </span>
    );
};

export default MemorySplit;
