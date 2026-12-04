import AddGatewayDialog from '@/modules/gateways/components/AddGatewayDialog';
import Bar from '@/shared/components/Bar';
import GatewayCard from '@/modules/gateways/components/GatewayCard';
import RoleModelsPanel from '@/modules/gateways/components/RoleModelsPanel';
import { gateways, roleModels } from '@/mock/gateways';
import { Cable, Plus } from 'lucide-react';
import { useState } from 'react';

const GatewaysPage = () => {
    const [isAdding, setAdding] = useState(false);
    const models = [...new Set(gateways.flatMap((gateway) => gateway.models))];

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <Bar actions={(
                <button type='button' onClick={() => setAdding(true)} className='flex h-7 items-center gap-1.5 rounded-md border border-line px-2.5 text-[12.5px] hover:bg-hover'>
                    <Plus className='size-[15px]' aria-hidden='true' />
                    Add a gateway
                </button>
            )}>
                <Cable className='size-4 text-muted' aria-hidden='true' />
                <h1 className='text-[13px] font-medium'>Gateways</h1>
            </Bar>
            <div className='min-h-0 flex-1 overflow-y-auto'>
                <div className='mx-auto flex w-full max-w-[60rem] flex-col gap-8 px-4 py-6 sm:px-6'>
                    {gateways.map((gateway) => <GatewayCard key={gateway.id} gateway={gateway} />)}
                    <RoleModelsPanel initial={roleModels} models={models} />
                </div>
            </div>
            <AddGatewayDialog isOpen={isAdding} onClose={() => setAdding(false)} />
        </div>
    );
};

export default GatewaysPage;
