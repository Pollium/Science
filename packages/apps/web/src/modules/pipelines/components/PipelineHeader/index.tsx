import StageTrack from '@/modules/pipelines/components/StageTrack';
import { KIND_LABEL, STATUS_TONE } from '@/modules/pipelines/utils/labels';
import { compact, hours, usd } from '@/shared/utils/format';
import { Pipeline } from '@science/contracts/pipelines/domain';

const computeOf = (value: number): string => {
    const shown = hours(value);
    if(shown === '0') return '';

    return ` · ${shown} compute ${shown === '1' ? 'hour' : 'hours'}`;
};

const PipelineHeader = ({ pipeline }: { pipeline: Pipeline }) => (
    <div className='flex shrink-0 flex-col gap-4 border-b border-line px-4 pb-6 pt-4 sm:px-6 lg:flex-row lg:items-start lg:gap-12'>
        <div className='flex min-w-0 flex-1 flex-col gap-2'>
            <span className='text-[12px] text-muted'>{KIND_LABEL[pipeline.kind]}{pipeline.area === '' ? '' : ` · ${pipeline.area}`}</span>
            {pipeline.question === '' ? null : <p className='max-w-[56rem] text-balance text-[20px] font-semibold leading-[1.35] tracking-[-0.02em] text-foreground'>{pipeline.question}</p>}
        </div>
        <div className='flex shrink-0 flex-col gap-2 lg:items-end lg:pt-7'>
            <StageTrack kind={pipeline.kind} stages={pipeline.stages} tone={STATUS_TONE[pipeline.status]} isLabelFirst />
            <span className='text-[12px] text-faint tabular-nums'>{compact(pipeline.spend.tokens)} tokens · {usd(pipeline.spend.costUsd)}{computeOf(pipeline.spend.computeHours)}</span>
        </div>
    </div>
);

export default PipelineHeader;
