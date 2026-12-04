import AgentGraph from '@/modules/pipelines/components/AgentGraph';
import AgentPeek from '@/modules/pipelines/components/AgentPeek';
import Composer from '@/shared/components/Composer';
import MessageRow from '@/modules/pipelines/components/MessageRow';
import { Agent, AgentMessage } from '@science/contracts/agents/domain';
import { toast } from '@heroui/react';
import { useEffect, useRef, useState } from 'react';

interface FleetViewProps{
    agents: Agent[];
    lanes: string[];
    messages: AgentMessage[];
    freshCount: number;
    isLive: boolean;
}

const FEED = 30;

const FleetView = ({ agents, lanes, messages, freshCount, isLive }: FleetViewProps) => {
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const list = useRef<HTMLUListElement>(null);
    const selected = agents.find((agent) => agent.id === selectedId);
    const feed = messages.slice(-FEED);
    const lead = agents.find((agent) => agent.role === 'lead');
    const [recipient, setRecipient] = useState(lead?.name ?? 'Lead');
    const recipients = agents.filter((agent) => agent.status !== 'planned').map((agent) => agent.name);

    useEffect(() => {
        const element = list.current;
        if(element !== null) element.scrollTop = element.scrollHeight;
    }, [feed.length, selected]);

    return (
        <div className='flex flex-col lg:min-h-0 lg:flex-1 lg:flex-row'>
            <div className='relative h-[26rem] shrink-0 bg-band lg:h-auto lg:min-w-0 lg:flex-1 lg:shrink'>
                <AgentGraph agents={agents} lanes={lanes} messages={messages} selectedId={selectedId} onSelect={setSelectedId} />
                <p className='pointer-events-none absolute bottom-3 right-3 rounded-md border border-line bg-panel/90 px-2 py-1 text-[11.5px] text-muted backdrop-blur'>
                    {agents.length} agents · {messages.length} messages · select one to see what it is doing
                </p>
            </div>
            <div className='flex flex-col border-t border-line lg:min-h-0 lg:w-[23rem] lg:shrink-0 lg:border-s lg:border-t-0'>
                {selected === undefined ? (
                    <>
                        <div className='flex h-11 shrink-0 items-center gap-2 border-b border-line px-4'>
                            <span className='text-[13px] font-medium'>Messages</span>
                            {isLive ? <span className='text-[12px] text-live'>Live</span> : null}
                        </div>
                        <ul ref={list} className='divide-y divide-line lg:min-h-0 lg:flex-1 lg:overflow-y-auto'>
                            {feed.map((message, index) => <MessageRow key={message.id} message={message} agents={agents} isFresh={index >= feed.length - freshCount} />)}
                        </ul>
                        <div className='shrink-0 border-t border-line p-3'>
                            <Composer placeholder='Message the fleet…' choice={{ label: 'Send to', value: recipient, options: recipients, onChange: setRecipient }} onSend={() => toast(`Sent to ${recipient}.`)} />
                        </div>
                    </>
                ) : (
                    <AgentPeek agent={selected} agents={agents} messages={messages} onClose={() => setSelectedId(null)} />
                )}
            </div>
        </div>
    );
};

export default FleetView;
