import AgentMark from '@/modules/pipelines/components/AgentMark';
import Composer from '@/modules/pipelines/components/Composer';
import MessageRow from '@/modules/pipelines/components/MessageRow';
import Row from '@/shared/components/Row';
import StatusDot from '@/shared/components/StatusDot';
import Tool from '@/shared/components/Tool';
import { AGENT_STATUS_LABEL, AGENT_STATUS_TONE, ROLE_DUTY, ROLE_LABEL } from '@/modules/pipelines/utils/labels';
import { count } from '@/shared/utils/format';
import { Agent, AgentMessage } from '@science/contracts/agents/domain';
import { X } from 'lucide-react';

interface AgentPeekProps{
    agent: Agent;
    agents: Agent[];
    messages: AgentMessage[];
    onClose: () => void;
}

const RECENT = 4;

const AgentPeek = ({ agent, agents, messages, onClose }: AgentPeekProps) => {
    const own = messages.filter((message) => message.fromId === agent.id || message.toId === agent.id);
    const peers = [...new Set(own.map((message) => message.fromId === agent.id ? message.toId : message.fromId))];

    return (
        <aside aria-label={agent.name} className='flex min-h-0 flex-col bg-panel'>
            <div className='flex h-11 shrink-0 items-center gap-2 border-b border-line px-3'>
                <AgentMark role={agent.role} size='sm' />
                <span className='min-w-0 truncate text-[13px] font-medium'>{agent.name}</span>
                <span className='ms-auto'><Tool icon={X} hint='Close' onPress={onClose} /></span>
            </div>
            <div className='flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto pb-6 pt-4'>
                <div className='flex flex-col gap-1.5 px-4'>
                    <span className='text-[17px] font-semibold tracking-[-0.01em]'>{agent.name}</span>
                    <span className='text-[12.5px] text-muted'>{ROLE_LABEL[agent.role]}</span>
                    <p className='pt-1 text-[13px] leading-[1.5] text-foreground/85'>{ROLE_DUTY[agent.role]}</p>
                </div>
                <div className='flex flex-col gap-0.5 px-4'>
                    <Row label='Status'>
                        <StatusDot tone={AGENT_STATUS_TONE[agent.status]} isPulsing={agent.status === 'working'} />
                        {AGENT_STATUS_LABEL[agent.status]}
                    </Row>
                    <Row label='Doing now'><span className='leading-[1.45]'>{agent.task}</span></Row>
                    <Row label='Model'><span className='font-mono text-[12px]'>{agent.model}</span></Row>
                    <Row label='Tokens'>{count(agent.tokens)}</Row>
                    <Row label='Talks with'>{peers.length === 0 ? <span className='text-faint'>Nobody yet</span> : peers.map((id) => agents.find((peer) => peer.id === id)?.name).join(', ')}</Row>
                </div>
                <div className='flex flex-col gap-1'>
                    <h3 className='px-4 text-[13px] font-medium'>Recent messages</h3>
                    {own.length === 0 ? <p className='px-4 text-[12.5px] text-muted'>No messages yet.</p> : (
                        <ul className='divide-y divide-line'>
                            {own.slice(-RECENT).reverse().map((message) => <MessageRow key={message.id} message={message} agents={agents} />)}
                        </ul>
                    )}
                </div>
            </div>
            <div className='shrink-0 border-t border-line p-3'>
                <Composer placeholder={`Tell ${agent.name} something…`} recipient={agent.name} />
            </div>
        </aside>
    );
};

export default AgentPeek;
