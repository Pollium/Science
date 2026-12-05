import SelectField from '@/shared/components/SelectField';
import { ROLE_LABEL } from '@/modules/pipelines/utils/labels';
import { AgentRole } from '@science/contracts/agents/domain';
import { RoleModel } from '@science/contracts/gateways/domain';
import { modelLabel } from '@/shared/utils/models';

interface RoleModelsProps{
    assigned: RoleModel[];
    models: string[];
    onAssign: (role: AgentRole, model: string) => void;
}

const RoleModels = ({ assigned, models, onAssign }: RoleModelsProps) => (
    <ul className='min-h-0 flex-1 overflow-y-auto'>
        {assigned.map((entry) => (
            <li key={entry.role} className='flex h-12 items-center gap-4 border-b border-line px-4 last:border-b-0'>
                <span className='min-w-0 flex-1 truncate text-[13px]'>{ROLE_LABEL[entry.role]}</span>
                <SelectField label={`Model for ${ROLE_LABEL[entry.role]}`} value={entry.model} options={models} labelOf={modelLabel} onChange={(model) => onAssign(entry.role, model)} />
            </li>
        ))}
    </ul>
);

export default RoleModels;
