import Composer from '@/shared/components/Composer';
import MessageThread from '@/modules/pipelines/components/MessageThread';
import Row from '@/shared/components/Row';
import StatusText from '@/shared/components/StatusText';
import Tool from '@/shared/components/Tool';
import { AGENT_STATUS_LABEL, AGENT_STATUS_TONE } from '@/modules/pipelines/utils/labels';
import { useSendMessage } from '@/modules/pipelines/hooks/use-send-message';
import { modelLabel } from '@/shared/utils/models';
import { count } from '@/shared/utils/format';
import { isOpen } from '@/modules/terminals/utils/labels';
import { Link } from 'react-router-dom';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { terminalRoutes } from '@science/contracts/terminals/routes';
import { Agent, AgentMessage } from '@science/contracts/agents/domain';
import { ScrollShadow } from '@heroui/react';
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
    const peers = [...new Set(own.map((message) => message.fromId === agent.id ? message.toId : message.fromId))].flatMap((id) => agents.filter((peer) => peer.id === id));
    const terminals = useQuery(terminalRoutes.list, { path: { id: agent.pipelineId } }).data?.filter((terminal) => terminal.agentId === agent.id) ?? [];
    const open = terminals.filter(isOpen).length;
    const send = useSendMessage(agent.pipelineId);

    return (
        <aside aria-label={agent.name} className='flex max-h-full w-[22rem] flex-col overflow-hidden glass rounded-2xl shadow-[0_0_0_1px_var(--line),0_24px_48px_-20px_rgba(0,0,0,0.35)]'>
            <div className='flex h-12 shrink-0 items-center gap-2 ps-4 pe-2'>
                <span className='min-w-0 truncate text-[14px] font-semibold tracking-[-0.01em]'>{agent.name}</span>
                <span className='ms-auto'><Tool icon={X} hint='Close' onPress={onClose} /></span>
            </div>
            <ScrollShadow hideScrollBar size={28} className='flex min-h-0 flex-1 flex-col gap-5 pb-3'>
                <div className='flex flex-col gap-0.5 px-4'>
                    <Row label='Status'>
                        <StatusText tone={AGENT_STATUS_TONE[agent.status]}>{AGENT_STATUS_LABEL[agent.status]}</StatusText>
                    </Row>
                    <Row label='Doing now'><span className='leading-[1.45]'>{agent.task}</span></Row>
                    <Row label='Model'>{modelLabel(agent.model)}</Row>
                    <Row label='Tokens'>{count(agent.tokens)}</Row>
                    {terminals.length === 0 ? null : (
                        <Row label='Terminals'>
                            <Link to={`/pipelines/${agent.pipelineId}?tab=terminals&agent=${encodeURIComponent(agent.id)}`} className='hover:underline'>{open === 0 ? `${terminals.length} closed` : `${open} open`}</Link>
                        </Row>
                    )}
                    <Row label='Talks with'>{peers.length === 0 ? <span className='text-faint'>Nobody yet</span> : peers.map((peer) => peer.name).join(', ')}</Row>
                </div>
                <div className='flex flex-col gap-1'>
                    <h3 className='px-4 text-[13px] font-medium'>Recent messages</h3>
                    {own.length === 0 ? <p className='px-4 text-[12.5px] text-muted'>No messages yet.</p> : (
                        <MessageThread messages={own.slice(-RECENT)} agents={agents} />
                    )}
                </div>
            </ScrollShadow>
            <div className='shrink-0 p-2.5'>
                <Composer placeholder={`Message ${agent.name}…`} onSend={(turn) => send(agent, turn.text)} />
            </div>
        </aside>
    );
};

export default AgentPeek;
