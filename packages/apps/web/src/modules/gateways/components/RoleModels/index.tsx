import SelectField from '@/shared/components/SelectField';
import { ROLE_DUTY, ROLE_LABEL } from '@/modules/pipelines/utils/labels';
import { RoleModel } from '@science/contracts/gateways/domain';
import { useState } from 'react';

interface RoleModelsProps{
    initial: RoleModel[];
    models: string[];
}

const RoleModels = ({ initial, models }: RoleModelsProps) => {
    const [assigned, setAssigned] = useState(initial);

    const assign = (role: RoleModel['role'], model: string) => setAssigned(assigned.map((entry) => entry.role === role ? { ...entry, model } : entry));

    return (
        <ul>
            {assigned.map((entry) => (
                <li key={entry.role} className='flex items-center gap-4 border-b border-line px-4 py-2.5 last:border-b-0'>
                    <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
                        <span className='text-[13px]'>{ROLE_LABEL[entry.role]}</span>
                        <span className='truncate text-[12px] text-muted'>{ROLE_DUTY[entry.role]}</span>
                    </span>
                    <SelectField label={`Model for ${ROLE_LABEL[entry.role]}`} value={entry.model} options={models} onChange={(model) => assign(entry.role, model)} />
                </li>
            ))}
        </ul>
    );
};

export default RoleModels;
