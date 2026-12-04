import { ROLE_ICON } from '@/modules/pipelines/utils/labels';
import { AgentRole } from '@science/contracts/agents/domain';

interface AgentMarkProps{
    role: AgentRole;
    size?: 'sm' | 'md';
}

const AgentMark = ({ role, size = 'md' }: AgentMarkProps) => {
    const Icon = ROLE_ICON[role];

    return (
        <span className={`grid shrink-0 place-items-center border border-line bg-band text-foreground/75 ${size === 'md' ? 'size-7 rounded-md' : 'size-5 rounded-[5px]'}`} aria-hidden='true'>
            <Icon className={size === 'md' ? 'size-[15px]' : 'size-3'} />
        </span>
    );
};

export default AgentMark;
