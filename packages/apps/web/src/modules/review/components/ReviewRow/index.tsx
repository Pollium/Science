import { REVIEW_KIND_LABEL, REVIEW_STATE_LABEL } from '@/modules/review/utils/labels';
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

    return (
        <li>
            <button type='button' aria-pressed={isSelected} onClick={onSelect} className={`flex w-full items-start gap-3 border-b border-line px-4 py-3 text-left transition-colors ${isSelected ? 'bg-pressed' : 'hover:bg-hover'}`}>
                <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
                    <span className='truncate text-[13px] text-foreground'>{item.title}</span>
                    <span className='truncate text-[12px] text-muted'>{REVIEW_KIND_LABEL[item.kind]} · {pipeline?.title}</span>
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
