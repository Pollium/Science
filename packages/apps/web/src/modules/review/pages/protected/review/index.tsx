import Bar from '@/shared/components/Bar';
import ReviewDetail from '@/modules/review/components/ReviewDetail';
import ReviewRow from '@/modules/review/components/ReviewRow';
import ViewTabs from '@/shared/components/ViewTabs';
import { reviewItems } from '@/mock/reviews';
import { ClipboardCheck } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

type View = 'waiting' | 'all';

const ReviewPage = () => {
    const [params] = useSearchParams();
    const asked = reviewItems.find((item) => item.id === params.get('item'));
    const [view, setView] = useState<View>(asked === undefined || asked.state === 'waiting' ? 'waiting' : 'all');
    const shown = reviewItems.filter((item) => view === 'all' || item.state === 'waiting');
    const [selectedId, setSelectedId] = useState(asked?.id ?? shown[0]?.id ?? '');
    const selected = shown.find((item) => item.id === selectedId) ?? shown[0];
    const waiting = reviewItems.filter((item) => item.state === 'waiting').length;

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <Bar>
                <ClipboardCheck className='size-4 text-muted' aria-hidden='true' />
                <h1 className='text-[13px] font-medium'>Review</h1>
                <span className='text-[12.5px] text-faint'>{waiting}</span>
                <ViewTabs value={view} onChange={setView} className='ms-3 flex' options={[{ id: 'waiting', label: 'Waiting for you', count: String(waiting) }, { id: 'all', label: 'All' }]} />
            </Bar>
            <div className='flex min-h-0 flex-1 flex-col md:flex-row'>
                <ul className='shrink-0 overflow-y-auto border-line md:w-[24rem] md:border-e'>
                    {shown.map((item) => <ReviewRow key={item.id} item={item} isSelected={item.id === selected?.id} onSelect={() => setSelectedId(item.id)} />)}
                </ul>
                <div className='min-h-0 flex-1 overflow-y-auto'>
                    {selected === undefined ? <p className='px-6 py-12 text-center text-[13px] text-muted'>Nothing is waiting for you. The fleet will ask here when it needs a decision.</p> : <ReviewDetail key={selected.id} item={selected} />}
                </div>
            </div>
        </div>
    );
};

export default ReviewPage;
