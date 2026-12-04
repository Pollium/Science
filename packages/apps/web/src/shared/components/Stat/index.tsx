interface StatProps{
    label: string;
    value: string;
    total?: string;
}

const Stat = ({ label, value, total = '' }: StatProps) => (
    <div className='flex min-w-0 flex-col justify-between gap-5 bg-panel px-4 py-4 sm:px-6'>
        <span className='text-[12.5px] text-muted'>{label}</span>
        <span className='flex items-baseline gap-1.5 tabular-nums'>
            <span className='text-[28px] font-medium leading-none tracking-[-0.03em] text-foreground'>{value}</span>
            {total === '' ? null : <span className='text-[14px] text-faint'>/ {total}</span>}
        </span>
    </div>
);

export default Stat;
