import { STATUS_LABEL, STATUS_TONE, stageLabel } from '@/modules/pipelines/utils/labels';
import StatusText from '@/shared/components/StatusText';
import { Pipeline, StageId } from '@science/contracts/pipelines/domain';
import { ReviewItem } from '@science/contracts/reviews/domain';
import { ClipboardCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

interface ReviewEmptyProps{
    pipelines: Pipeline[];
    decided: ReviewItem[];
    onSeeAll: () => void;
}

const EARLY: StageId[] = ['survey', 'gap'];
const MIDDLE: StageId[] = ['plan', 'run', 'write'];

const nextAsk = (pipeline: Pipeline, stage: StageId): string => {
    if(pipeline.checks.question && EARLY.includes(stage)) return 'Asks you at the question';
    if(pipeline.checks.everyFigure && MIDDLE.includes(stage)) return 'Asks you at its next figure';

    return 'Asks you when the paper is done';
};

const ReviewEmpty = ({ pipelines, decided, onSeeAll }: ReviewEmptyProps) => {
    const open = pipelines.filter((pipeline) => pipeline.status !== 'done');
    const isWorking = open.some((pipeline) => pipeline.status === 'running');

    return (
        <div className='mx-auto flex w-full max-w-xl flex-col items-center px-6 pb-16 pt-[14vh] text-center'>
            <span className='relative grid size-12 place-items-center rounded-full bg-foreground/[0.06]'>
                {isWorking ? <span className='absolute inset-0 rounded-full bg-live/20 motion-safe:animate-ping [animation-duration:2.4s]' aria-hidden='true' /> : null}
                <ClipboardCheck className='relative size-6 text-foreground' aria-hidden='true' />
            </span>
            <h2 className='mt-5 text-[15px] font-medium text-foreground'>Nothing is waiting for you</h2>
            <p className='mt-2 max-w-sm text-[13px] leading-relaxed text-muted'>The fleet stops here when it has the question, when it is unsure of a figure, and when the paper is ready for you to sign.</p>

            {open.length === 0 ? null : (
                <ul className='mt-8 w-full overflow-hidden rounded-3xl bg-foreground/[0.04] text-left'>
                    {open.map((pipeline) => {
                        const stage = pipeline.stages.find((entry) => entry.state === 'active') ?? pipeline.stages.find((entry) => entry.state === 'next');

                        return (
                            <li key={pipeline.id} className='border-t border-line first:border-t-0'>
                                <Link to={`/pipelines/${pipeline.id}`} className='flex flex-col gap-1 px-5 py-3.5 transition-colors hover:bg-hover'>
                                    <span className='flex items-baseline gap-3'>
                                        <span className='min-w-0 flex-1 truncate text-[13.5px] font-medium text-foreground'>{pipeline.title}</span>
                                        <span className='shrink-0 text-[12px]'><StatusText tone={STATUS_TONE[pipeline.status]}>{STATUS_LABEL[pipeline.status]}</StatusText></span>
                                    </span>
                                    {stage === undefined ? null : <span className='text-[12.5px] text-muted'>{stageLabel(pipeline.kind, stage.id)}. {nextAsk(pipeline, stage.id)}.</span>}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}

            {decided.length === 0 ? null : <button type='button' onClick={onSeeAll} className='mt-6 rounded-full px-3 py-1.5 text-[12.5px] font-medium text-muted transition-colors hover:bg-hover hover:text-foreground'>See the {decided.length} you decided</button>}
        </div>
    );
};

export default ReviewEmpty;
