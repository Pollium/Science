import { pipelineById } from '@/mock/pipelines';
import { templateById } from '@/mock/templates';
import { ReviewItem } from '@science/contracts/reviews/domain';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const ResumeCard = ({ item }: { item: ReviewItem }) => {
    const pipeline = pipelineById(item.pipelineId);
    if(pipeline === undefined) return null;
    const page = templateById(pipeline.templateId)?.previews[0];

    return (
        <Link to={`/pipelines/${pipeline.id}?tab=review`} className='grid h-full min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-5 rounded-3xl bg-foreground/[0.04] p-5 transition-colors motion-reduce:transition-none hover:bg-foreground/[0.07]'>
            <span className='flex min-w-0 flex-col justify-between gap-6'>
                <span className='text-[12px] text-muted'>Continue where you left off</span>
                <span className='flex min-w-0 flex-col gap-1'>
                    <span className='line-clamp-2 text-[20px] font-semibold leading-tight tracking-tight text-foreground'>{item.title}</span>
                    <span className='flex min-w-0 items-center justify-between gap-2 text-[13px] text-muted'>
                        <span className='truncate'>{pipeline.title}</span>
                        <ChevronRight className='size-3.5 shrink-0' aria-hidden='true' />
                    </span>
                </span>
            </span>
            <span aria-hidden='true' className='hidden h-full w-[20rem] grid-cols-[1.45fr_1fr] overflow-hidden rounded-2xl sm:grid'>
                <span className='relative overflow-hidden bg-[#d9d9db]'>
                    {page === undefined ? null : <img src={page} alt='' className='absolute left-1/2 top-3 w-[88%] -translate-x-1/2 rounded-[3px] shadow-[0_6px_18px_rgba(0,0,0,0.18)]' />}
                </span>
                <span className='flex flex-col justify-end bg-[#1c2a6b] p-3'>
                    <span className='line-clamp-5 text-[11px] font-medium leading-[1.35] text-white'>{pipeline.question}</span>
                </span>
            </span>
        </Link>
    );
};

export default ResumeCard;
