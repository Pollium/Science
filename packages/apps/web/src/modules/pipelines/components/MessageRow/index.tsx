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
        <li className={`flex flex-col gap-1 px-4 py-3.5 ${isFresh ? 'animate-enter' : ''}`}>
            <div className='flex items-baseline gap-1.5 text-[12.5px]'>
                <span className='font-medium text-foreground'>{from.name}</span>
                <span className='text-muted' aria-hidden='true'>→</span>
                <span className='sr-only'>to</span>
                <span className='text-muted'>{to.name}</span>
                {message.kind === 'objection' ? <span className='text-stop'>Objection</span> : null}
                <span className='ms-auto shrink-0 text-[12px] text-faint tabular-nums'>{clock(message.at)}</span>
            </div>
            <p className='text-[13px] leading-[1.55] text-foreground/85'>{message.body}</p>
        </li>
    );
};

export default MessageRow;
