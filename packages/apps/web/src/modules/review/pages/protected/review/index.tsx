import Bar from '@/shared/components/Bar';
import ReviewEmpty from '@/modules/review/components/ReviewEmpty';
import ReviewDetail from '@/modules/review/components/ReviewDetail';
import ReviewRow from '@/modules/review/components/ReviewRow';
import ViewTabs from '@/shared/components/ViewTabs';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { reviewRoutes } from '@science/contracts/reviews/routes';
import { ClipboardCheck } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';

type View = 'waiting' | 'all';

const ReviewPage = () => {
    const [params] = useSearchParams();
    const reviews = useQuery(reviewRoutes.list);
    const pipelines = useQuery(pipelineRoutes.list);
    const items = reviews.data ?? [];
    const asked = items.find((item) => item.id === params.get('item'));
    const [chosenView, setView] = useState<View | null>(null);
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const view = chosenView ?? (asked === undefined || asked.state === 'waiting' ? 'waiting' : 'all');
    const keptId = selectedId ?? asked?.id;
    const shown = items.filter((item) => view === 'all' || item.state === 'waiting' || item.id === keptId);
    const selected = shown.find((item) => item.id === keptId) ?? shown[0];
    const waiting = items.filter((item) => item.state === 'waiting').length;
    if(selectedId === null && selected !== undefined) setSelectedId(selected.id);

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <Bar>
                <ClipboardCheck className='size-4 text-muted' aria-hidden='true' />
                <h1 className='text-[13px] font-medium'>Review</h1>
                <span className='text-[12.5px] text-faint'>{waiting}</span>
                <ViewTabs value={view} onChange={setView} className='ms-3 flex' options={[{ id: 'waiting', label: 'Waiting for you', count: String(waiting) }, { id: 'all', label: 'All' }]} />
            </Bar>
            {selected === undefined ? (
                reviews.data === null ? null : <div className='min-h-0 flex-1 overflow-y-auto'><ReviewEmpty pipelines={pipelines.data ?? []} decided={items.filter((item) => item.state !== 'waiting')} onSeeAll={() => setView('all')} /></div>
            ) : (
                <div className='flex min-h-0 flex-1 flex-col md:flex-row'>
                    <ul className='shrink-0 overflow-y-auto border-line md:w-[24rem] md:border-e'>
                        {shown.map((item) => <ReviewRow key={item.id} item={item} isSelected={item.id === selected.id} onSelect={() => setSelectedId(item.id)} />)}
                    </ul>
                    <div className='min-h-0 flex-1 overflow-y-auto'>
                        <ReviewDetail key={selected.id} item={selected} />
                    </div>
                </div>
            )}
        </div>
    );
};

export default ReviewPage;
