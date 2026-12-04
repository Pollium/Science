import Bar from '@/shared/components/Bar';
import ClusterRow from '@/modules/clusters/components/ClusterRow';
import ConnectDialog from '@/modules/clusters/components/ConnectDialog';
import Stat from '@/shared/components/Stat';
import { clusters } from '@/mock/clusters';
import { Plus, Server } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';

const ClustersPage = () => {
    const [params, setParams] = useSearchParams();
    const isConnecting = params.get('connect') === '1';
    const online = clusters.filter((cluster) => cluster.status !== 'offline');
    const gpuCount = online.reduce((sum, cluster) => sum + cluster.gpus.reduce((total, gpu) => total + gpu.count, 0), 0);
    const cores = online.reduce((sum, cluster) => sum + cluster.cores, 0);
    const workspaces = clusters.reduce((sum, cluster) => sum + cluster.workspaceIds.length, 0);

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
                <span className='text-[12.5px] text-faint'>{clusters.length}</span>
            </Bar>
            <div className='min-h-0 flex-1 overflow-y-auto'>
                <div className='grid grid-cols-2 gap-px border-b border-line bg-line md:grid-cols-4'>
                    <Stat label='Online' value={String(online.length)} total={String(clusters.length)} />
                    <Stat label='GPUs online' value={String(gpuCount)} />
                    <Stat label='Cores' value={String(cores)} />
                    <Stat label='Workspaces running' value={String(workspaces)} />
                </div>
                <ul>{clusters.map((cluster) => <ClusterRow key={cluster.id} cluster={cluster} />)}</ul>
            </div>
            <ConnectDialog isOpen={isConnecting} onClose={() => setParams({})} />
        </div>
    );
};

export default ClustersPage;
