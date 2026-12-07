import StageTrack from '@/modules/pipelines/components/StageTrack';
import { KIND_LABEL, STATUS_TONE } from '@/modules/pipelines/utils/labels';
import { compact, hours, usd } from '@/shared/utils/format';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { useState } from 'react';

const LONG_QUESTION = 160;

const computeOf = (value: number): string => {
    const shown = hours(value);
    if(shown === '0') return '';

    return ` · ${shown} compute ${shown === '1' ? 'hour' : 'hours'}`;
};

const leadOf = ({ headline, question }: Pipeline): string => headline === '' ? question : headline;

const detailOf = (pipeline: Pipeline): string[] => [pipeline.headline === '' ? '' : pipeline.question, pipeline.area].filter((text) => text !== '');

const toggleLabelOf = (pipeline: Pipeline, isOpen: boolean): string => {
    if(isOpen) return 'Show less';

    return leadOf(pipeline) === '' ? 'Read the brief' : 'Full question and brief';
};

const PipelineHeader = ({ pipeline }: { pipeline: Pipeline }) => {
    const [isOpen, setOpen] = useState(false);
    const lead = leadOf(pipeline);
    const detail = detailOf(pipeline);
    const isClamped = !isOpen && pipeline.headline === '';
    const canOpen = detail.length > 0 || (pipeline.headline === '' && lead.length > LONG_QUESTION);

    return (
        <div className='flex shrink-0 flex-col gap-4 border-b border-line px-4 pb-5 pt-4 sm:px-6 lg:flex-row lg:items-start lg:gap-12'>
            <div className='flex min-w-0 flex-1 flex-col gap-1.5'>
                <span className='text-[12px] text-muted'>{KIND_LABEL[pipeline.kind]}</span>
                {lead === '' ? null : <h2 className={`max-w-[44rem] text-balance text-[18px] font-semibold leading-[1.35] tracking-[-0.01em] text-foreground ${isClamped ? 'line-clamp-2' : ''}`}>{lead}</h2>}
                {isOpen ? (
                    <div className='flex max-w-[48rem] flex-col gap-2 pt-1 text-[13px] leading-[1.55] text-muted'>
                        {detail.map((text) => <p key={text}>{text}</p>)}
                    </div>
                ) : null}
                {!canOpen ? null : (
                    <button type='button' aria-expanded={isOpen} onClick={() => setOpen(!isOpen)} className='w-fit text-[12px] text-muted transition-colors hover:text-foreground'>
                        {toggleLabelOf(pipeline, isOpen)}
                    </button>
                )}
            </div>
            <div className='flex shrink-0 flex-col gap-2 lg:items-end lg:pt-6'>
                <StageTrack kind={pipeline.kind} stages={pipeline.stages} tone={STATUS_TONE[pipeline.status]} isLabelFirst />
                <span className='text-[12px] text-faint tabular-nums'>{usd(pipeline.spend.costUsd)} · {compact(pipeline.spend.tokens)} tokens{computeOf(pipeline.spend.computeHours)}</span>
            </div>
        </div>
    );
};

export default PipelineHeader;
