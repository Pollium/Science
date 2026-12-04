import AgentMark from '@/modules/pipelines/components/AgentMark';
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
            {assigned.map((entry) => {
                const role = entry.role;

                return (
                    <li key={entry.role} className='flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-b-0'>
                        <AgentMark role={role} />
                        <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
                            <span className='text-[13px]'>{ROLE_LABEL[role]}</span>
                            <span className='truncate text-[12px] text-muted'>{ROLE_DUTY[role]}</span>
                        </span>
                        <label className='sr-only' htmlFor={`model-${entry.role}`}>Model for {ROLE_LABEL[role]}</label>
                        <select id={`model-${entry.role}`} value={entry.model} onChange={(event) => assign(entry.role, event.target.value)} className='h-7 shrink-0 rounded-md border border-line bg-panel px-2 font-mono text-[11.5px] outline-none focus:border-foreground/30'>
                            {models.map((model) => <option key={model} value={model}>{model}</option>)}
                        </select>
                    </li>
                );
            })}
        </ul>
    );
};

export default RoleModels;
