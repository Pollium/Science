import { ReactNode } from 'react';

interface WorkRailProps{
    label: string;
    children: ReactNode;
}

const WorkRail = ({ label, children }: WorkRailProps) => (
    <ol aria-label={label} className='relative flex flex-col gap-3 pb-1 text-[13px] before:absolute before:inset-y-1 before:left-2 before:w-px before:bg-foreground/10'>
        {children}
    </ol>
);

export default WorkRail;
