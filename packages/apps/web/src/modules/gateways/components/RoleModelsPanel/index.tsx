import Dialog from '@/shared/components/Dialog';
import DialogHead from '@/shared/components/DialogHead';
import RoleModels from '@/modules/gateways/components/RoleModels';
import { gatewayCopy } from '@/modules/gateways/utils/copy';
import { modelLabel } from '@/shared/utils/models';
import { toastFailure } from '@/shared/utils/failure';
import { AgentRole } from '@science/contracts/agents/domain';
import { RoleModel } from '@science/contracts/gateways/domain';
import { gatewayRoutes } from '@science/contracts/gateways/routes';
import { setData } from '@pollium/readable-react/query/data';
import { useMutation } from '@pollium/readable-react/query/useMutation';
import { ChevronRight } from 'lucide-react';
import { useState } from 'react';

interface RoleModelsPanelProps{
    assigned: RoleModel[];
    models: string[];
}

const summaryOf = (assigned: RoleModel[], models: string[]): string => models
    .map((model) => ({ model, count: assigned.filter((entry) => entry.model === model).length }))
    .filter((entry) => entry.count > 0)
    .map((entry) => `${entry.count} on ${modelLabel(entry.model)}`)
    .join(', ');

const RoleModelsPanel = ({ assigned, models }: RoleModelsPanelProps) => {
    const [isOpen, setOpen] = useState(false);
    const assignModel = useMutation(gatewayRoutes.assignModel, {
        optimistic: (chosen) => setData(gatewayRoutes.roleModels, {}, (current) => current?.map((entry) => entry.role === chosen.role ? chosen : entry))
    });

    const assign = async (role: AgentRole, model: string) => {
        try{
            await assignModel.run({ body: { role, model } });
        }catch(cause: unknown){
            toastFailure(cause, gatewayCopy);
        }
    };

    return (
        <>
            <button type='button' aria-haspopup='dialog' onClick={() => setOpen(true)} className='flex w-full items-center gap-4 rounded-lg border border-line bg-panel px-4 py-3.5 text-left transition-colors hover:bg-hover'>
                <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
                    <span className='text-[13px] font-medium text-foreground'>Model for each role</span>
                    <span className='truncate text-[12.5px] text-muted'>{summaryOf(assigned, models)}</span>
                </span>
                <ChevronRight className='size-4 shrink-0 text-faint' aria-hidden='true' />
            </button>
            <Dialog isOpen={isOpen} onClose={() => setOpen(false)} label='Model for each role' placement='right' width='max-w-[32rem]'>
                <DialogHead title='Model for each role' onClose={() => setOpen(false)} />
                <RoleModels assigned={assigned} models={models} onAssign={(role, model) => { void assign(role, model); }} />
            </Dialog>
        </>
    );
};

export default RoleModelsPanel;
