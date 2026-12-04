import StageTrack from '@/modules/pipelines/components/StageTrack';
import { KIND_LABEL, STATUS_TONE } from '@/modules/pipelines/utils/labels';
import { compact, usd } from '@/shared/utils/format';
import { Pipeline } from '@science/contracts/pipelines/domain';

const PipelineHeader = ({ pipeline }: { pipeline: Pipeline }) => (
    <div className='flex shrink-0 flex-col gap-3 border-b border-line px-4 py-5 sm:px-6'>
        <span className='text-[12px] text-muted'>{KIND_LABEL[pipeline.kind]} · {pipeline.area}</span>
        <p className='max-w-[54rem] text-balance text-[18px] font-medium leading-[1.4] tracking-[-0.015em] text-foreground'>{pipeline.question}</p>
        <div className='flex flex-wrap items-center gap-x-6 gap-y-2 pt-1'>
            <StageTrack kind={pipeline.kind} stages={pipeline.stages} tone={STATUS_TONE[pipeline.status]} />
            <span className='ms-auto text-[12px] text-faint tabular-nums'>{compact(pipeline.spend.tokens)} tokens · {usd(pipeline.spend.costUsd)}{pipeline.spend.computeHours === 0 ? '' : ` · ${pipeline.spend.computeHours} compute hours`}</span>
        </div>
    </div>
);

export default PipelineHeader;
