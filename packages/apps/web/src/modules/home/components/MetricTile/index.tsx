import { Link } from 'react-router-dom';

interface MetricTileProps{
    label: string;
    value: string;
    total?: string;
    to: string;
}

const MetricTile = ({ label, value, total = '', to }: MetricTileProps) => (
    <Link to={to} className='flex min-w-0 flex-col gap-3 rounded-3xl bg-foreground/[0.04] p-5 transition-colors motion-reduce:transition-none hover:bg-foreground/[0.07]'>
        <span className='truncate text-[12px] text-muted'>{label}</span>
        <span className='flex items-baseline gap-1 tabular-nums'>
            <span className='text-[20px] font-semibold leading-tight tracking-tight text-foreground'>{value}</span>
            {total === '' ? null : <span className='text-[13px] text-muted'>of {total}</span>}
        </span>
    </Link>
);

export default MetricTile;
