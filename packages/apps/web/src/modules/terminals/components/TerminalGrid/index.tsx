import TerminalTile from '@/modules/terminals/components/TerminalTile';
import { byActivity } from '@/modules/terminals/utils/labels';
import Empty from '@/shared/components/Empty';
import ViewTabs from '@/shared/components/ViewTabs';
import { Agent } from '@science/contracts/agents/domain';
import { Terminal } from '@science/contracts/terminals/domain';
import { useState } from 'react';

const ALL = 'all';

interface TerminalGridProps{
    terminals: Terminal[];
    agents: Agent[];
    agentId: string | null;
}

const TerminalGrid = ({ terminals, agents, agentId: chosenId }: TerminalGridProps) => {
    const [agentId, setAgentId] = useState(chosenId !== null && terminals.some((terminal) => terminal.agentId === chosenId) ? chosenId : ALL);
    const [wideId, setWideId] = useState<string | null>(null);

    if(terminals.length === 0) return <Empty>No terminals yet. An agent opens one when it runs something in the workspace.</Empty>;

    const owners = agents.filter((agent) => terminals.some((terminal) => terminal.agentId === agent.id));
    const nameOf = (id: string): string => agents.find((agent) => agent.id === id)?.name ?? 'Agent';
    const shown = terminals.filter((terminal) => agentId === ALL || terminal.agentId === agentId).sort(byActivity);
    const options = [
        { id: ALL, label: 'All', count: String(terminals.length) },
        ...owners.map((agent) => ({ id: agent.id, label: agent.name, count: String(terminals.filter((terminal) => terminal.agentId === agent.id).length) }))
    ];

    return (
        <div className='flex min-h-0 flex-1 flex-col lg:overflow-y-auto'>
            <div className='flex h-11 shrink-0 items-center border-b border-line px-3 sm:px-4'>
                <ViewTabs value={agentId} options={options} onChange={setAgentId} />
            </div>
            <div className='grid grid-cols-1 gap-3 p-3 sm:p-4 md:grid-cols-2 2xl:grid-cols-3'>
                {shown.map((terminal) => (
                    <TerminalTile
                        key={terminal.id}
                        terminal={terminal}
                        agentName={nameOf(terminal.agentId)}
                        isWide={wideId === terminal.id}
                        onToggle={() => setWideId(wideId === terminal.id ? null : terminal.id)}
                    />
                ))}
            </div>
        </div>
    );
};

export default TerminalGrid;
