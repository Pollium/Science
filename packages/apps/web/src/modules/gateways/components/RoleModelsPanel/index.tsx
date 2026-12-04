import Dialog from '@/shared/components/Dialog';
import DialogHead from '@/shared/components/DialogHead';
import RoleModels from '@/modules/gateways/components/RoleModels';
import { AgentRole } from '@science/contracts/agents/domain';
import { RoleModel } from '@science/contracts/gateways/domain';
import { ChevronRight } from 'lucide-react';
import { useState } from 'react';

interface RoleModelsPanelProps{
    initial: RoleModel[];
    models: string[];
}

const summaryOf = (assigned: RoleModel[], models: string[]): string => models
    .map((model) => ({ model, count: assigned.filter((entry) => entry.model === model).length }))
    .filter((entry) => entry.count > 0)
    .map((entry) => `${entry.count} on ${entry.model}`)
    .join(', ');

const RoleModelsPanel = ({ initial, models }: RoleModelsPanelProps) => {
    const [assigned, setAssigned] = useState(initial);
    const [isOpen, setOpen] = useState(false);

    const assign = (role: AgentRole, model: string) => setAssigned(assigned.map((entry) => entry.role === role ? { ...entry, model } : entry));

    return (
        <>
            <button type='button' aria-haspopup='dialog' onClick={() => setOpen(true)} className='flex w-full items-center gap-4 rounded-lg border border-line bg-panel px-4 py-3.5 text-left transition-colors hover:bg-hover'>
                <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
                    <span className='text-[13px] font-medium text-foreground'>Model for each role</span>
                    <span className='truncate text-[12.5px] text-muted'>{assigned.length} roles, {summaryOf(assigned, models)}</span>
                </span>
                <ChevronRight className='size-4 shrink-0 text-faint' aria-hidden='true' />
            </button>
            <Dialog isOpen={isOpen} onClose={() => setOpen(false)} label='Model for each role' placement='right' width='max-w-[32rem]'>
                <DialogHead title='Model for each role' onClose={() => setOpen(false)} />
                <p className='border-b border-line px-4 py-3 text-[12.5px] text-muted'>Every agent of a role thinks with this model unless a pipeline overrides it.</p>
                <RoleModels assigned={assigned} models={models} onAssign={assign} />
            </Dialog>
        </>
    );
};

export default RoleModelsPanel;
