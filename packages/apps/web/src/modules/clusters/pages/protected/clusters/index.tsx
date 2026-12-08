import Bar from '@/shared/components/Bar';
import ClusterRow from '@/modules/clusters/components/ClusterRow';
import ConnectDialog from '@/modules/clusters/components/ConnectDialog';
import Empty from '@/shared/components/Empty';
import Stat from '@/shared/components/Stat';
import { clusterCopy } from '@/modules/clusters/utils/copy';
import { clusterRoutes } from '@science/contracts/clusters/routes';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { Plus, Server } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

const LIVE_MS = 5_000;

const ClustersPage = () => {
    const [params, setParams] = useSearchParams();
    const list = useQuery(clusterRoutes.list, {}, { pollMs: LIVE_MS });
    const clusters = list.data ?? [];
    const isConnecting = params.get('connect') === '1';
    const online = clusters.filter((cluster) => cluster.status !== 'offline');
    const cores = online.reduce((sum, cluster) => sum + cluster.cores, 0);
    const busyCores = online.reduce((sum, cluster) => sum + Math.round(cluster.load * cluster.cores), 0);
    const memory = online.reduce((sum, cluster) => sum + cluster.memoryGb, 0);
    const usedMemory = online.reduce((sum, cluster) => sum + (cluster.memoryUsedGb ?? 0), 0);
    const workspaces = clusters.reduce((sum, cluster) => sum + cluster.workloads.length, 0);

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <Bar actions={(
                <button type='button' onClick={() => setParams({ connect: '1' })} className='flex h-7 items-center gap-1.5 rounded-md bg-foreground px-2.5 text-[12.5px] font-medium text-panel hover:opacity-90'>
                    <Plus className='size-[15px]' aria-hidden='true' />
                    Connect a machine
                </button>
            )}>
                <Server className='size-4 text-muted' aria-hidden='true' />
                <h1 className='text-[13px] font-medium'>Clusters</h1>
                {list.data === null ? null : <span className='text-[12.5px] text-faint'>{clusters.length}</span>}
            </Bar>
            <div className='min-h-0 flex-1 overflow-y-auto'>
                <div className='grid grid-cols-2 gap-px border-b border-line bg-line md:grid-cols-4'>
                    <Stat label='Online' value={String(online.length)} total={String(clusters.length)} />
                    <Stat label='Cores in use' value={String(busyCores)} total={String(cores)} />
                    <Stat label='Memory in use' value={String(Math.round(usedMemory))} total={`${memory} GB`} />
                    <Stat label='Workspaces running' value={String(workspaces)} />
                </div>
                {list.data === null && list.error !== undefined ? <Empty>{clusterCopy(list.error)}</Empty> : null}
                <ul>{clusters.map((cluster) => <ClusterRow key={cluster.id} cluster={cluster} />)}</ul>
            </div>
            <ConnectDialog isOpen={isConnecting} onClose={() => setParams({})} />
        </div>
    );
};

export default ClustersPage;
