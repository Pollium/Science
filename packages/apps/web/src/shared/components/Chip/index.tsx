import { ReactNode } from 'react';

interface ChipProps{
    children: ReactNode;
    dot?: string;
    isMono?: boolean;
}

const Chip = ({ children, dot = '', isMono = false }: ChipProps) => (
    <span className={`inline-flex h-[22px] max-w-full shrink-0 items-center gap-1.5 rounded-full border border-line px-2 text-[11.5px] text-muted ${isMono ? 'font-mono' : ''}`}>
        {dot === '' ? null : <span className='size-1.5 shrink-0 rounded-full' style={{ backgroundColor: dot }} aria-hidden='true' />}
        <span className='truncate'>{children}</span>
    </span>
);

export default Chip;
