import Composer from '@/shared/components/Composer';
import MessageThread from '@/modules/pipelines/components/MessageThread';
import Row from '@/shared/components/Row';
import StatusText from '@/shared/components/StatusText';
import Tool from '@/shared/components/Tool';
import { AGENT_STATUS_LABEL, AGENT_STATUS_TONE, ROLE_DUTY } from '@/modules/pipelines/utils/labels';
import { count } from '@/shared/utils/format';
import { terminalsOf } from '@/mock/terminals';
import { isOpen } from '@/modules/terminals/utils/labels';
import { Link } from 'react-router-dom';
import { Agent, AgentMessage } from '@science/contracts/agents/domain';
import { toast } from '@heroui/react';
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
    const terminals = terminalsOf(agent.pipelineId).filter((terminal) => terminal.agentId === agent.id);
    const open = terminals.filter(isOpen).length;

    return (
        <aside aria-label={agent.name} className='flex max-h-full w-[22rem] flex-col overflow-hidden rounded-2xl bg-raised shadow-[0_0_0_1px_var(--line),0_24px_48px_-20px_rgba(0,0,0,0.35)]'>
            <div className='flex h-12 shrink-0 items-center gap-2 border-b border-line ps-4 pe-2'>
                <span className='min-w-0 truncate text-[14px] font-semibold tracking-[-0.01em]'>{agent.name}</span>
                <span className='ms-auto'><Tool icon={X} hint='Close' onPress={onClose} /></span>
            </div>
            <div className='flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pb-4 pt-3.5'>
                <p className='px-4 text-[13px] leading-[1.5] text-muted'>{ROLE_DUTY[agent.role]}</p>
                <div className='flex flex-col gap-0.5 px-4'>
                    <Row label='Status'>
                        <StatusText tone={AGENT_STATUS_TONE[agent.status]}>{AGENT_STATUS_LABEL[agent.status]}</StatusText>
                    </Row>
                    <Row label='Doing now'><span className='leading-[1.45]'>{agent.task}</span></Row>
                    <Row label='Model'>{agent.model}</Row>
                    <Row label='Tokens'>{count(agent.tokens)}</Row>
                    {terminals.length === 0 ? null : (
                        <Row label='Terminals'>
                            <Link to={`/pipelines/${agent.pipelineId}?tab=terminals&agent=${encodeURIComponent(agent.id)}`} className='hover:underline'>{open === 0 ? `${terminals.length} closed` : `${open} open`}</Link>
                        </Row>
                    )}
                    <Row label='Talks with'>{peers.length === 0 ? <span className='text-faint'>Nobody yet</span> : peers.map((id) => agents.find((peer) => peer.id === id)?.name).join(', ')}</Row>
                </div>
                <div className='flex flex-col gap-1'>
                    <h3 className='px-4 text-[13px] font-medium'>Recent messages</h3>
                    {own.length === 0 ? <p className='px-4 text-[12.5px] text-muted'>No messages yet.</p> : (
                        <MessageThread messages={own.slice(-RECENT)} agents={agents} />
                    )}
                </div>
            </div>
            <div className='shrink-0 border-t border-line p-3'>
                <Composer placeholder={`Message ${agent.name}…`} onSend={() => toast(`Sent to ${agent.name}.`)} />
            </div>
        </aside>
    );
};

export default AgentPeek;
