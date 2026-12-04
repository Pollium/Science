import StageTrack from '@/modules/pipelines/components/StageTrack';
import { KIND_LABEL } from '@/modules/pipelines/utils/labels';
import { compact, usd } from '@/shared/utils/format';
import { Pipeline } from '@science/contracts/pipelines/domain';

const PipelineHeader = ({ pipeline }: { pipeline: Pipeline }) => (
    <div className='flex shrink-0 flex-col gap-3 border-b border-line px-4 pb-4 pt-5 sm:px-6'>
        <div className='flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[12px] text-muted'>
            <span>{KIND_LABEL[pipeline.kind]} · {pipeline.area}</span>
            <span className='ms-auto hidden text-faint tabular-nums md:inline'>{compact(pipeline.spend.tokens)} tokens · {usd(pipeline.spend.costUsd)} · {pipeline.spend.computeHours} compute hours</span>
        </div>
        <p className='max-w-[60rem] text-balance text-[17px] font-medium leading-[1.45] tracking-[-0.01em] text-foreground'>{pipeline.question}</p>
        <div className='pt-1'><StageTrack kind={pipeline.kind} stages={pipeline.stages} /></div>
    </div>
);

export default PipelineHeader;
