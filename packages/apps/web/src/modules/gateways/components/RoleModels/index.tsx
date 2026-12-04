import SelectField from '@/shared/components/SelectField';
import { ROLE_DUTY, ROLE_LABEL } from '@/modules/pipelines/utils/labels';
import { AgentRole } from '@science/contracts/agents/domain';
import { RoleModel } from '@science/contracts/gateways/domain';

interface RoleModelsProps{
    assigned: RoleModel[];
    models: string[];
    onAssign: (role: AgentRole, model: string) => void;
}

const RoleModels = ({ assigned, models, onAssign }: RoleModelsProps) => (
    <ul className='min-h-0 flex-1 overflow-y-auto'>
        {assigned.map((entry) => (
            <li key={entry.role} className='flex items-center gap-4 border-b border-line px-4 py-3 last:border-b-0'>
                <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
                    <span className='text-[13px]'>{ROLE_LABEL[entry.role]}</span>
                    <span className='text-[12px] leading-[1.45] text-muted'>{ROLE_DUTY[entry.role]}</span>
                </span>
                <SelectField label={`Model for ${ROLE_LABEL[entry.role]}`} value={entry.model} options={models} onChange={(model) => onAssign(entry.role, model)} />
            </li>
        ))}
    </ul>
);

export default RoleModels;
