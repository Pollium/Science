import SpotlightBackdrop from '@/modules/home/components/SpotlightBackdrop';
import SpotlightPreview from '@/modules/home/components/SpotlightPreview';
import { spotlights } from '@/modules/home/utils/spotlight';
import { ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const ADVANCE_MS = 6_500;

const Spotlight = () => {
    const [index, setIndex] = useState(0);
    const [isHeld, setHeld] = useState(false);
    const current = spotlights[index];

    useEffect(() => {
        if(isHeld) return;

        const id = setTimeout(() => setIndex((shown) => (shown + 1) % spotlights.length), ADVANCE_MS);

        return () => clearTimeout(id);
    }, [index, isHeld]);

    return (
        <section
            aria-roledescription='carousel'
            aria-label='Highlights'
            onMouseEnter={() => setHeld(true)}
            onMouseLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={() => setHeld(false)}
            className='relative h-[17rem] shrink-0 overflow-hidden border-b border-line'
        >
            {spotlights.map((spotlight, position) => <SpotlightBackdrop key={spotlight.id} palette={spotlight.palette} isShown={position === index} />)}
            <div key={current.id} aria-roledescription='slide' aria-label={`${index + 1} of ${spotlights.length}`} className='animate-enter relative flex h-full'>
                <div className='flex min-w-0 flex-1 flex-col justify-center gap-2 px-6 sm:px-9'>
                    <h2 className='line-clamp-2 max-w-[26rem] text-balance text-[24px] font-semibold leading-[1.15] tracking-[-0.02em] text-white'>{current.title}</h2>
                    <p className='truncate text-[13px] text-white/70'>{current.meta}</p>
                    <Link to={current.to} className='mt-3 flex w-fit items-center gap-1 text-[13px] font-medium text-white hover:underline'>
                        {current.action}
                        <ChevronRight className='size-4' aria-hidden='true' />
                    </Link>
                </div>
                <SpotlightPreview preview={current.preview} />
            </div>
            <div className='absolute bottom-5 left-6 flex items-center gap-1.5 sm:left-9'>
                {spotlights.map((spotlight, position) => (
                    <button
                        key={spotlight.id}
                        type='button'
                        aria-label={`Show ${spotlight.title}`}
                        aria-current={position === index}
                        onClick={() => setIndex(position)}
                        className={`h-1.5 rounded-full transition-[width,background-color] duration-300 ${position === index ? 'w-5 bg-white' : 'w-1.5 bg-white/40 hover:bg-white/70'}`}
                    />
                ))}
            </div>
        </section>
    );
};

export default Spotlight;
