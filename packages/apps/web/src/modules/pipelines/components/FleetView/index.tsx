import AgentGraph from '@/modules/pipelines/components/AgentGraph';
import AgentPeek from '@/modules/pipelines/components/AgentPeek';
import MessageRow from '@/modules/pipelines/components/MessageRow';
import StatusDot from '@/shared/components/StatusDot';
import { Agent, AgentMessage } from '@science/contracts/agents/domain';
import { useState } from 'react';

interface FleetViewProps{
    agents: Agent[];
    lanes: string[];
    messages: AgentMessage[];
    freshCount: number;
    isLive: boolean;
}

const FEED = 12;

const FleetView = ({ agents, lanes, messages, freshCount, isLive }: FleetViewProps) => {
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const selected = agents.find((agent) => agent.id === selectedId);
    const feed = messages.slice(-FEED).reverse();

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
                            <span className='text-[13px] font-medium'>Live</span>
                            {isLive ? <StatusDot tone='live' isPulsing /> : null}
                            <span className='ms-auto text-[12px] text-faint'>Newest first</span>
                        </div>
                        <ul className='divide-y divide-line lg:min-h-0 lg:flex-1 lg:overflow-y-auto'>
                            {feed.map((message, index) => <MessageRow key={message.id} message={message} agents={agents} isFresh={index < freshCount} />)}
                        </ul>
                    </>
                ) : (
                    <AgentPeek agent={selected} agents={agents} messages={messages} onClose={() => setSelectedId(null)} />
                )}
            </div>
        </div>
    );
};

export default FleetView;
