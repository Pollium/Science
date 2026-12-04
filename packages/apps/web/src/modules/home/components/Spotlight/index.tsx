import SpotlightBackdrop from '@/modules/home/components/SpotlightBackdrop';
import SpotlightSlide, { SlidePhase } from '@/modules/home/components/SpotlightSlide';
import { spotlights } from '@/modules/home/utils/spotlight';
import { useState } from 'react';

interface Position{
    current: number;
    previous: number;
}

const ADVANCE_MS = 6_500;

const phaseOf = (position: Position, index: number): SlidePhase => {
    if(index === position.current) return 'shown';

    return index === position.previous ? 'leaving' : 'waiting';
};

const Spotlight = () => {
    const [position, setPosition] = useState<Position>({ current: 0, previous: -1 });
    const [isHeld, setHeld] = useState(false);

    const show = (index: number) => {
        if(index === position.current) return;
        setPosition({ current: index, previous: position.current });
    };

    return (
        <section
            aria-roledescription='carousel'
            aria-label='What Science does'
            onMouseEnter={() => setHeld(true)}
            onMouseLeave={() => setHeld(false)}
            onFocus={() => setHeld(true)}
            onBlur={() => setHeld(false)}
            className='relative min-h-[15rem] overflow-hidden border-t border-line lg:border-t-0'
        >
            {spotlights.map((spotlight, index) => <SpotlightBackdrop key={spotlight.id} palette={spotlight.palette} isShown={index === position.current} />)}
            {spotlights.map((spotlight, index) => (
                <SpotlightSlide key={spotlight.id} spotlight={spotlight} phase={phaseOf(position, index)} label={`${index + 1} of ${spotlights.length}`} />
            ))}
            <div className='absolute bottom-5 left-6 flex items-center gap-1.5 sm:left-8'>
                {spotlights.map((spotlight, index) => (
                    <button
                        key={spotlight.id}
                        type='button'
                        aria-label={`Show ${spotlight.title}`}
                        aria-current={index === position.current}
                        onClick={() => show(index)}
                        className={`relative h-1.5 overflow-hidden rounded-full transition-[width,background-color] duration-500 ease-[var(--ease-emphasized)] ${index === position.current ? 'w-8 bg-white/30' : 'w-1.5 bg-white/40 hover:bg-white/70'}`}
                    >
                        {index === position.current ? (
                            <span
                                className='spot-progress absolute inset-y-0 left-0 rounded-full bg-white'
                                style={{ animationDuration: `${ADVANCE_MS}ms`, animationPlayState: isHeld ? 'paused' : 'running' }}
                                onAnimationEnd={() => show((index + 1) % spotlights.length)}
                            />
                        ) : null}
                    </button>
                ))}
            </div>
        </section>
    );
};

export default Spotlight;
