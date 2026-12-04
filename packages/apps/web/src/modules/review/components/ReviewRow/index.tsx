import { REVIEW_STATE_LABEL } from '@/modules/review/utils/labels';
import { elapsed } from '@/shared/utils/format';
import { ReviewItem } from '@science/contracts/reviews/domain';

interface ReviewRowProps{
    item: ReviewItem;
    isSelected: boolean;
    onSelect: () => void;
}

const ReviewRow = ({ item, isSelected, onSelect }: ReviewRowProps) => (
    <li>
        <button type='button' aria-pressed={isSelected} onClick={onSelect} className={`flex h-11 w-full items-center gap-2 border-b border-line px-4 text-left transition-colors ${isSelected ? 'bg-pressed' : 'hover:bg-hover'}`}>
            <span className='min-w-0 flex-1 truncate text-[13px] text-foreground'>{item.title}</span>
            {item.state === 'waiting' ? null : <span className='shrink-0 text-[12px] text-muted'>{REVIEW_STATE_LABEL[item.state]}</span>}
            <span className='w-8 shrink-0 text-right text-[12px] text-faint tabular-nums'>{elapsed(item.requestedAt)}</span>
        </button>
    </li>
);

export default ReviewRow;
