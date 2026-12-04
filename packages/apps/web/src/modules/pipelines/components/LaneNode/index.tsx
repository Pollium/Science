import { LaneFlowNode } from '@/modules/pipelines/utils/graph';
import { NODE_WIDTH } from '@/modules/pipelines/utils/routing';
import { NodeProps } from '@xyflow/react';

const LaneNode = ({ data }: NodeProps<LaneFlowNode>) => (
    <span style={{ width: NODE_WIDTH }} className='pointer-events-none block border-b border-line pb-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-faint'>{data.label}</span>
);

export default LaneNode;
