import { ReactNode } from 'react';

interface GaugeProps{
    label: string;
    value: string;
    children: ReactNode;
}

const Gauge = ({ label, value, children }: GaugeProps) => (
    <span className='hidden min-w-0 flex-col gap-1.5 md:flex'>
        <span className='flex justify-between gap-2 text-[12px]'>
            <span className='text-muted'>{label}</span>
            <span title={value} className='truncate text-faint tabular-nums'>{value}</span>
        </span>
        {children}
    </span>
);

export default Gauge;
