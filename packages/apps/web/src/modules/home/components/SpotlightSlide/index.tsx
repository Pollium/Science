import SpotlightPreview from '@/modules/home/components/SpotlightPreview';
import { Spotlight } from '@/modules/home/utils/spotlight';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export type SlidePhase = 'waiting' | 'shown' | 'leaving';

interface SpotlightSlideProps{
    spotlight: Spotlight;
    phase: SlidePhase;
    label: string;
}

const SpotlightSlide = ({ spotlight, phase, label }: SpotlightSlideProps) => {
    const isShown = phase === 'shown';

    return (
        <div data-phase={phase} aria-roledescription='slide' aria-label={label} aria-hidden={!isShown} inert={!isShown} className='absolute inset-0 flex'>
            <div className='flex min-w-0 flex-1 flex-col justify-center gap-4 px-6 pb-6 sm:px-8'>
                <h2 className='spot-rise line-clamp-3 max-w-[19rem] text-balance text-[25px] font-semibold leading-[1.12] tracking-[-0.025em] text-white'>{spotlight.title}</h2>
                <Link to={spotlight.to} className='spot-rise flex w-fit items-center gap-1 text-[13px] font-medium text-white/85 hover:text-white [--delay:110ms]'>
                    {spotlight.action}
                    <ChevronRight className='size-4' aria-hidden='true' />
                </Link>
            </div>
            <SpotlightPreview preview={spotlight.preview} />
        </div>
    );
};

export default SpotlightSlide;
