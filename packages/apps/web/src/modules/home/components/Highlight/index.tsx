import Grain, { Palette } from '@/shared/components/Grain';
import { REVIEW_KIND_LABEL } from '@/modules/review/utils/labels';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { ReviewItem, ReviewKind } from '@science/contracts/reviews/domain';
import { Link } from 'react-router-dom';

const PALETTE: Record<ReviewKind, Palette> = {
    question: { deep: '#2a0d03', mid: '#c2410c', light: '#ff9a4d', streak: '#ffe0b8' },
    paper: { deep: '#081236', mid: '#1c3aa8', light: '#5d86ff', streak: '#f3b5ff' },
    figure: { deep: '#03211a', mid: '#0b6a50', light: '#3fd0a2', streak: '#d2fff0' },
    claim: { deep: '#260a24', mid: '#86277a', light: '#f07fd9', streak: '#ffd6f5' },
    limit: { deep: '#241a02', mid: '#8a6408', light: '#f2c23a', streak: '#fff0bf' }
};

const Highlight = ({ item, waiting }: { item: ReviewItem; waiting: number }) => {
    const pipeline = useQuery(pipelineRoutes.list).data?.find((entry) => entry.id === item.pipelineId);
    const palette = PALETTE[item.kind];

    return (
        <section aria-label='Waiting for you' className='rounded-2xl border border-line p-1'>
            <div className='flex min-h-[6.5rem] items-stretch overflow-hidden rounded-xl border border-line bg-band'>
                <span className='relative hidden w-28 shrink-0 sm:block'><Grain palette={palette} /></span>
                <div className='flex min-w-0 flex-1 flex-col justify-center gap-1 px-5 py-4'>
                    <span className='text-[12px] text-muted'>{REVIEW_KIND_LABEL[item.kind]} waiting for you{waiting > 1 ? `, and ${waiting - 1} more` : ''}</span>
                    <h2 className='truncate text-[16px] font-semibold tracking-[-0.01em] text-foreground'>{item.title}</h2>
                    <p className='line-clamp-2 max-w-[38rem] text-[13px] leading-[1.5] text-muted'>{pipeline?.title}</p>
                </div>
                <div className='flex shrink-0 items-center pe-5'>
                    <Link to={`/pipelines/${item.pipelineId}?tab=review`} className='flex h-10 items-center rounded-lg px-4 text-[13.5px] font-medium text-white transition-[filter] hover:brightness-110' style={{ background: `linear-gradient(180deg, ${palette.light}, ${palette.mid})`, boxShadow: `0 6px 18px -6px ${palette.mid}` }}>Review now</Link>
                </div>
            </div>
        </section>
    );
};

export default Highlight;
