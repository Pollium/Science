import { ArrowRight, Hand } from 'lucide-react';

interface WaitingBannerProps{
    title: string;
    onOpen: () => void;
}

const WaitingBanner = ({ title, onOpen }: WaitingBannerProps) => (
    <button type='button' onClick={onOpen} className='flex shrink-0 items-center gap-2.5 border-b border-line bg-wait/10 px-4 py-2 text-left text-[12.5px] transition-colors hover:bg-wait/15 sm:px-6'>
        <Hand className='size-4 shrink-0 text-wait' aria-hidden='true' />
        <span className='text-foreground'>The fleet is waiting for you.</span>
        <span className='truncate text-muted'>{title}</span>
        <ArrowRight className='ms-auto size-4 shrink-0 text-muted' aria-hidden='true' />
    </button>
);

export default WaitingBanner;
