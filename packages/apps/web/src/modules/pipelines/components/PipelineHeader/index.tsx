import KindChip from '@/modules/pipelines/components/KindChip';
import StageTrack from '@/modules/pipelines/components/StageTrack';
import { compact, usd } from '@/shared/utils/format';
import { Pipeline } from '@science/contracts/pipelines/domain';

interface PipelineHeaderProps{
    pipeline: Pipeline;
    templateName: string;
    clusterName: string;
}

const PipelineHeader = ({ pipeline, templateName, clusterName }: PipelineHeaderProps) => (
    <div className='flex shrink-0 flex-col gap-4 border-b border-line px-4 pb-4 pt-5 sm:px-6'>
        <div className='flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-muted'>
            <KindChip kind={pipeline.kind} />
            <span>{pipeline.area}</span>
            <span className='text-faint'>·</span>
            <span>{templateName}</span>
            <span className='text-faint'>·</span>
            <span>{clusterName}</span>
            <span className='ms-auto hidden tabular-nums text-faint md:inline'>{compact(pipeline.spend.tokens)} tokens · {usd(pipeline.spend.costUsd)} · {pipeline.spend.computeHours} compute hours</span>
        </div>
        <p className='max-w-[62rem] text-balance font-serif text-[18px] leading-[1.4] text-foreground'>{pipeline.question}</p>
        <StageTrack kind={pipeline.kind} stages={pipeline.stages} />
    </div>
);

export default PipelineHeader;
