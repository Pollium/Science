import AgentMark from '@/modules/pipelines/components/AgentMark';
import StatusDot from '@/shared/components/StatusDot';
import { AGENT_STATUS_LABEL, AGENT_STATUS_TONE } from '@/modules/pipelines/utils/labels';
import { AgentFlowNode } from '@/modules/pipelines/utils/graph';
import { compact } from '@/shared/utils/format';
import { Handle, NodeProps, Position } from '@xyflow/react';

const frameOf = (isPlanned: boolean, isSelected: boolean, isLatest: boolean): string => {
    if(isSelected) return 'border-foreground/50 bg-raised shadow-[0_0_0_3px_var(--pressed)]';
    if(isPlanned) return 'border-dashed border-faint/60 bg-transparent opacity-70';
    if(isLatest) return 'border-foreground/30 bg-raised shadow-[0_1px_2px_rgba(0,0,0,0.05)]';

    return 'border-line bg-raised shadow-[0_1px_2px_rgba(0,0,0,0.05)]';
};

const AgentNode = ({ data, selected }: NodeProps<AgentFlowNode>) => {
    const { agent, isLatest } = data;

    return (
        <div className={`w-[188px] rounded-lg border px-3 py-2.5 transition-[border-color,box-shadow] ${frameOf(agent.status === 'planned', selected, isLatest)}`}>
            <Handle type='target' position={Position.Left} />
            <div className='flex items-center gap-2'>
                <AgentMark role={agent.role} size='sm' />
                <span className='min-w-0 flex-1 truncate text-[12.5px] font-medium text-foreground'>{agent.name}</span>
            </div>
            <p className='mt-1.5 line-clamp-2 text-[11.5px] leading-[1.4] text-muted'>{agent.task}</p>
            <div className='mt-2 flex items-center gap-1.5 text-[10.5px] text-muted'>
                <StatusDot tone={AGENT_STATUS_TONE[agent.status]} isPulsing={agent.status === 'working'} />
                {AGENT_STATUS_LABEL[agent.status]}
                {agent.tokens === 0 ? null : <span className='ms-auto text-faint tabular-nums'>{compact(agent.tokens)} tokens</span>}
            </div>
            <Handle type='source' position={Position.Right} />
        </div>
    );
};

export default AgentNode;
