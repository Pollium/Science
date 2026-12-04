import { LaneFlowNode } from '@/modules/pipelines/utils/graph';
import { NodeProps } from '@xyflow/react';

const LaneNode = ({ data }: NodeProps<LaneFlowNode>) => (
    <span className='pointer-events-none block w-[188px] border-b border-line pb-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-faint'>{data.label}</span>
);

export default LaneNode;
