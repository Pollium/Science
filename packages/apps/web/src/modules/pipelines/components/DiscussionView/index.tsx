import Composer from '@/modules/pipelines/components/Composer';
import MessageRow from '@/modules/pipelines/components/MessageRow';
import ViewTabs from '@/shared/components/ViewTabs';
import { Agent, AgentMessage, MessageKind } from '@science/contracts/agents/domain';
import { useState } from 'react';

interface DiscussionViewProps{
    agents: Agent[];
    messages: AgentMessage[];
}

type Filter = 'all' | MessageKind;

const FILTERS: { id: Filter; label: string }[] = [
    { id: 'all', label: 'Everything' },
    { id: 'objection', label: 'Objections' },
    { id: 'finding', label: 'Findings' },
    { id: 'artifact', label: 'Artifacts' },
    { id: 'handoff', label: 'Hand-offs' }
];

const DiscussionView = ({ agents, messages }: DiscussionViewProps) => {
    const [filter, setFilter] = useState<Filter>('all');
    const shown = messages.filter((message) => filter === 'all' || message.kind === filter);
    const counted = FILTERS.map((option) => ({ ...option, count: String(option.id === 'all' ? messages.length : messages.filter((message) => message.kind === option.id).length) }));

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <div className='flex h-10 shrink-0 items-center border-b border-line px-4'>
                <ViewTabs value={filter} options={counted} onChange={setFilter} />
            </div>
            <ul className='mx-auto min-h-0 w-full max-w-[48rem] flex-1 divide-y divide-line overflow-y-auto'>
                {shown.map((message) => <MessageRow key={message.id} message={message} agents={agents} />)}
            </ul>
            <div className='mx-auto w-full max-w-[48rem] shrink-0 p-3'>
                <Composer placeholder='Ask the lead, challenge a result or redirect the fleet…' recipient='the lead' />
            </div>
        </div>
    );
};

export default DiscussionView;
