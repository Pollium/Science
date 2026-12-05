import StageTrack from '@/modules/pipelines/components/StageTrack';
import { KIND_LABEL, STATUS_TONE } from '@/modules/pipelines/utils/labels';
import { compact, usd } from '@/shared/utils/format';
import { Pipeline } from '@science/contracts/pipelines/domain';

const PipelineHeader = ({ pipeline }: { pipeline: Pipeline }) => (
    <div className='flex shrink-0 flex-col gap-4 border-b border-line px-4 pb-6 pt-4 sm:px-6 lg:flex-row lg:items-start lg:gap-12'>
        <div className='flex min-w-0 flex-1 flex-col gap-2'>
            <span className='text-[12px] text-muted'>{KIND_LABEL[pipeline.kind]}{pipeline.area === '' ? '' : ` · ${pipeline.area}`}</span>
            {pipeline.question === '' ? null : <p className='max-w-[56rem] text-balance text-[20px] font-semibold leading-[1.35] tracking-[-0.02em] text-foreground'>{pipeline.question}</p>}
        </div>
        <div className='flex shrink-0 flex-col gap-2 lg:items-end lg:pt-7'>
            <StageTrack kind={pipeline.kind} stages={pipeline.stages} tone={STATUS_TONE[pipeline.status]} isLabelFirst />
            <span className='text-[12px] text-faint tabular-nums'>{compact(pipeline.spend.tokens)} tokens · {usd(pipeline.spend.costUsd)}{pipeline.spend.computeHours === 0 ? '' : ` · ${pipeline.spend.computeHours} compute hours`}</span>
        </div>
    </div>
);

export default PipelineHeader;
