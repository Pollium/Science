import Empty from '@/shared/components/Empty';
import ReviewDetail from '@/modules/review/components/ReviewDetail';
import { ReviewItem } from '@science/contracts/reviews/domain';

const ReviewTab = ({ items }: { items: ReviewItem[] }) => (
    <div className='min-h-0 flex-1 divide-y divide-line overflow-y-auto'>
        {items.length === 0 ? <Empty>Nothing to review yet. The fleet asks for you at the question, at each figure it is unsure of, and when the paper is done.</Empty> : null}
        {items.map((item) => <ReviewDetail key={item.id} item={item} />)}
    </div>
);

export default ReviewTab;
