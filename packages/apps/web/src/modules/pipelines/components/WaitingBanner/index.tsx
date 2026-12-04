import { ArrowRight } from 'lucide-react';

interface WaitingBannerProps{
    title: string;
    onOpen: () => void;
}

const WaitingBanner = ({ title, onOpen }: WaitingBannerProps) => (
    <button type='button' onClick={onOpen} className='flex shrink-0 items-center gap-2 border-b border-line px-4 py-2 text-left text-[12.5px] transition-colors hover:bg-hover sm:px-6'>
        <span className='shrink-0 font-medium text-wait'>Needs you</span>
        <span className='truncate text-foreground/85'>{title}</span>
        <ArrowRight className='ms-auto size-4 shrink-0 text-muted' aria-hidden='true' />
    </button>
);

export default WaitingBanner;
