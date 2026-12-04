import StatusText from '@/shared/components/StatusText';
import { AGENT_STATUS_LABEL, AGENT_STATUS_TONE } from '@/modules/pipelines/utils/labels';
import { AgentFlowNode } from '@/modules/pipelines/utils/graph';
import { NODE_HEIGHT, NODE_WIDTH } from '@/modules/pipelines/utils/routing';
import { compact } from '@/shared/utils/format';
import { Handle, NodeProps, Position } from '@xyflow/react';

const frameOf = (isPlanned: boolean, isSelected: boolean, isLatest: boolean): string => {
    if(isSelected) return 'border-foreground/50 bg-raised shadow-[0_0_0_3px_var(--pressed)]';
    if(isPlanned) return 'border-dashed border-faint/60 bg-transparent opacity-70';
    if(isLatest) return 'border-foreground/30 bg-raised';

    return 'border-line bg-raised';
};

const AgentNode = ({ data, selected }: NodeProps<AgentFlowNode>) => {
    const { agent, isLatest } = data;

    return (
        <div style={{ width: NODE_WIDTH, height: NODE_HEIGHT }} className={`flex flex-col overflow-hidden rounded-lg border px-3 py-2.5 transition-[border-color,box-shadow] ${frameOf(agent.status === 'planned', selected, isLatest)}`}>
            <Handle type='target' position={Position.Left} className='opacity-0' />
            <span className='block truncate text-[12.5px] font-medium text-foreground'>{agent.name}</span>
            <p className='mt-1 line-clamp-2 text-[11.5px] leading-[1.4] text-muted'>{agent.task}</p>
            <div className='mt-auto flex items-center gap-1.5 text-[11px]'>
                <StatusText tone={AGENT_STATUS_TONE[agent.status]}>{AGENT_STATUS_LABEL[agent.status]}</StatusText>
                {agent.tokens === 0 ? null : <span className='ms-auto text-faint tabular-nums'>{compact(agent.tokens)} tokens</span>}
            </div>
            <Handle type='source' position={Position.Right} className='opacity-0' />
        </div>
    );
};

export default AgentNode;
