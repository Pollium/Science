interface StatProps{
    label: string;
    value: string;
    detail: string;
}

const Stat = ({ label, value, detail }: StatProps) => (
    <div className='flex min-w-0 flex-col gap-1 border-line px-4 py-4 sm:px-6 [&:not(:last-child)]:border-e'>
        <span className='text-[12.5px] text-muted'>{label}</span>
        <span className='text-[22px] font-medium tracking-[-0.02em] text-foreground tabular-nums'>{value}</span>
        <span className='truncate text-[12px] text-faint'>{detail}</span>
    </div>
);

export default Stat;
