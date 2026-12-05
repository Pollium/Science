import StatusText from '@/shared/components/StatusText';
import { AGENT_STATUS_LABEL, AGENT_STATUS_TONE } from '@/modules/pipelines/utils/labels';
import { AgentFlowNode } from '@/modules/pipelines/utils/graph';
import { AgentStatus } from '@science/contracts/agents/domain';
import { NODE_HEIGHT, NODE_WIDTH } from '@/modules/pipelines/utils/routing';
import { Handle, NodeProps, Position } from '@xyflow/react';

const RAIL: Record<AgentStatus, string> = {
    working: 'node-rail-live',
    waiting: 'bg-wait',
    blocked: 'bg-stop',
    idle: 'bg-foreground/10',
    planned: '',
    done: 'bg-foreground/10'
};

const frameOf = (status: AgentStatus, isSelected: boolean): string => {
    if(status === 'planned') return 'border-dashed border-foreground/15 bg-transparent';
    if(isSelected) return 'border-foreground/40 bg-raised shadow-[0_0_0_4px_var(--pressed),0_14px_30px_-16px_rgba(0,0,0,0.35)]';
    if(status === 'waiting') return 'node-waiting border-wait/60 bg-raised';

    return 'border-line bg-raised shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_26px_-18px_rgba(0,0,0,0.35)] hover:border-foreground/25';
};

const AgentNode = ({ data, selected }: NodeProps<AgentFlowNode>) => {
    const { agent } = data;
    const isQuiet = agent.status === 'done' || agent.status === 'planned';

    return (
        <div style={{ width: NODE_WIDTH, height: NODE_HEIGHT }} className={`relative flex flex-col overflow-hidden rounded-xl border px-3 pb-2.5 pt-3 transition-[border-color,box-shadow] ${frameOf(agent.status, selected)}`}>
            <Handle type='target' position={Position.Left} className='opacity-0' />
            {RAIL[agent.status] === '' ? null : <span aria-hidden='true' className={`absolute inset-x-0 top-0 h-[3px] ${RAIL[agent.status]}`} />}
            <span className='flex items-baseline gap-2'>
                <span className={`min-w-0 flex-1 truncate text-[13px] font-semibold tracking-[-0.01em] ${isQuiet ? 'text-foreground/60' : 'text-foreground'}`}>{agent.name}</span>
                <span className='shrink-0 text-[11px] font-medium'><StatusText tone={AGENT_STATUS_TONE[agent.status]}>{AGENT_STATUS_LABEL[agent.status]}</StatusText></span>
            </span>
            <p className={`mt-1.5 line-clamp-2 text-[11.5px] leading-[1.45] ${isQuiet ? 'text-faint' : 'text-muted'}`}>{agent.task}</p>
            <Handle type='source' position={Position.Right} className='opacity-0' />
        </div>
    );
};

export default AgentNode;
