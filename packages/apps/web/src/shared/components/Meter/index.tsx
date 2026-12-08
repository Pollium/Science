interface MeterProps{
    value: number;
    label: string;
    warnAt?: number;
}

const PERCENT = 100;

const Meter = ({ value, label, warnAt = Infinity }: MeterProps) => (
    <span role='meter' aria-label={label} aria-valuemin={0} aria-valuemax={1} aria-valuenow={value} className='block h-1 w-full overflow-hidden rounded-full bg-pressed'>
        <span className={`block h-full rounded-full ${value >= warnAt ? 'bg-wait/80' : 'bg-foreground/45'}`} style={{ width: `${Math.round(value * PERCENT)}%` }} />
    </span>
);

export default Meter;
