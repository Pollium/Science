import TerminalGrid from '@/modules/terminals/components/TerminalGrid';
import { useTerminals } from '@/modules/terminals/hooks/use-terminals';
import Empty from '@/shared/components/Empty';
import { Agent } from '@science/contracts/agents/domain';

interface PipelineTerminalsProps{
    pipelineId: string;
    agents: Agent[];
    agentId: string | null;
}

const PipelineTerminals = ({ pipelineId, agents, agentId }: PipelineTerminalsProps) => {
    const terminals = useTerminals(pipelineId);

    if(terminals.data === null) return terminals.error === undefined ? null : <Empty>The terminals did not load.</Empty>;

    return <TerminalGrid terminals={terminals.data} agents={agents} agentId={agentId} />;
};

export default PipelineTerminals;
