import AgentMark from '@/modules/pipelines/components/AgentMark';
import { MESSAGE_LABEL } from '@/modules/pipelines/utils/labels';
import { clock } from '@/shared/utils/format';
import { Agent, AgentMessage } from '@science/contracts/agents/domain';
import { ArrowRight } from 'lucide-react';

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
        <li className={`flex gap-3 px-4 py-3 ${isFresh ? 'animate-enter' : ''}`}>
            <AgentMark role={from.role} />
            <div className='flex min-w-0 flex-1 flex-col gap-1'>
                <div className='flex items-center gap-1.5 text-[12px]'>
                    <span className='font-medium text-foreground'>{from.name}</span>
                    <ArrowRight className='size-3 text-faint' aria-hidden='true' />
                    <span className='text-muted'>{to.name}</span>
                    <span className={`ms-1 ${message.kind === 'objection' ? 'text-stop' : 'text-muted'}`}>· {MESSAGE_LABEL[message.kind]}</span>
                    <span className='ms-auto shrink-0 text-faint tabular-nums'>{clock(message.at)}</span>
                </div>
                <p className='text-[13px] leading-[1.55] text-foreground/90'>{message.body}</p>
            </div>
        </li>
    );
};

export default MessageRow;
