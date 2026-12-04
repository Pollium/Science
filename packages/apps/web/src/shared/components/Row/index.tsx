import { ReactNode } from 'react';

interface RowProps{
    label: string;
    children: ReactNode;
}

const Row = ({ label, children }: RowProps) => (
    <div className='grid min-h-8 grid-cols-[6.75rem_minmax(0,1fr)] items-center gap-2'>
        <span className='text-[12.5px] text-muted'>{label}</span>
        <div className='flex min-h-7 min-w-0 flex-wrap items-center gap-1.5 text-[13px] text-foreground'>{children}</div>
    </div>
);

export default Row;
