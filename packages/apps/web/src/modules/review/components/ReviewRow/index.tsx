import { REVIEW_KIND_ICON, REVIEW_STATE_LABEL } from '@/modules/review/utils/labels';
import { pipelineById } from '@/mock/pipelines';
import { relative } from '@/shared/utils/format';
import { ReviewItem } from '@science/contracts/reviews/domain';

interface ReviewRowProps{
    item: ReviewItem;
    isSelected: boolean;
    onSelect: () => void;
}

const ReviewRow = ({ item, isSelected, onSelect }: ReviewRowProps) => {
    const pipeline = pipelineById(item.pipelineId);
    const Icon = REVIEW_KIND_ICON[item.kind];

    return (
        <li>
            <button type='button' aria-pressed={isSelected} onClick={onSelect} className={`flex w-full items-start gap-3 border-b border-line px-4 py-3 text-left transition-colors ${isSelected ? 'bg-pressed' : 'hover:bg-hover'}`}>
                <Icon className='mt-0.5 size-4 shrink-0 text-muted' aria-hidden='true' />
                <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
                    <span className='truncate text-[13px] text-foreground'>{item.title}</span>
                    <span className='flex min-w-0 items-center gap-1.5 text-[12px] text-muted'>
                        <span className='size-2 shrink-0 rounded-[3px]' style={{ backgroundColor: pipeline?.color }} aria-hidden='true' />
                        <span className='truncate'>{pipeline?.title}</span>
                    </span>
                </span>
                <span className='flex shrink-0 flex-col items-end gap-0.5 text-[12px]'>
                    <span className='text-faint'>{relative(item.requestedAt)}</span>
                    {item.state === 'waiting' ? null : <span className='text-muted'>{REVIEW_STATE_LABEL[item.state]}</span>}
                </span>
            </button>
        </li>
    );
};

export default ReviewRow;
