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
                <div className='grid grid-cols-2 border-b border-line md:grid-cols-4'>
                    <Stat label='Online' value={`${online.length} of ${clusters.length}`} detail='machines calling in now' />
                    <Stat label='GPUs' value={String(gpuCount)} detail='on machines that are online' />
                    <Stat label='Cores' value={String(cores)} detail='available to workspaces' />
                    <Stat label='Workspaces' value={String(workspaces)} detail='Ubuntu containers running' />
                </div>
                <ul>{clusters.map((cluster) => <ClusterRow key={cluster.id} cluster={cluster} />)}</ul>
                <p className='px-4 py-6 text-[12.5px] leading-[1.55] text-muted sm:px-6'>Each pipeline gets its own Ubuntu container on the machine you choose, with VS Code in the browser and root inside. The runner keeps the budget, the time limit and the network rules outside the container, where the agents cannot change them.</p>
            </div>
            <ConnectDialog isOpen={isConnecting} onClose={() => setParams({})} />
        </div>
    );
};

export default ClustersPage;
