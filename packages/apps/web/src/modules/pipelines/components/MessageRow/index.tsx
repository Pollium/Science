import { MESSAGE_LABEL } from '@/modules/pipelines/utils/labels';
import { clock } from '@/shared/utils/format';
import { Agent, AgentMessage } from '@science/contracts/agents/domain';

interface MessageRowProps{
    message: AgentMessage;
    agents: Agent[];
    isFresh?: boolean;
}

const MessageRow = ({ message, agents, isFresh = false }: MessageRowProps) => {
    const from = agents.find((agent) => agent.id === message.fromId);
    const to = agents.find((agent) => agent.id === message.toId);
    if(from === undefined || to === undefined) return null;

    return (
        <li className={`flex flex-col gap-1 px-4 py-3 ${isFresh ? 'animate-enter' : ''}`}>
            <div className='flex items-baseline gap-1.5 text-[12px]'>
                <span className='font-medium text-foreground'>{from.name}</span>
                <span className='text-faint'>to</span>
                <span className='text-muted'>{to.name}</span>
                <span className={message.kind === 'objection' ? 'text-stop' : 'text-faint'}>· {MESSAGE_LABEL[message.kind]}</span>
                <span className='ms-auto shrink-0 text-faint tabular-nums'>{clock(message.at)}</span>
            </div>
            <p className='text-[13px] leading-[1.55] text-foreground/90'>{message.body}</p>
        </li>
    );
};

export default MessageRow;
