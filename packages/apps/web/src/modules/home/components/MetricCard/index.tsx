import TrendChart from '@/modules/home/components/TrendChart';
import { Metric, MetricUnit } from '@science/contracts/analytics/domain';
import { compact, count, usd } from '@/shared/utils/format';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

interface MetricCardProps{
    metric: Metric;
    isLarge: boolean;
}

const FORMAT: Record<MetricUnit, (value: number) => string> = {
    usd: (value) => value < 10 ? `$${value.toFixed(2)}` : usd(value),
    count: (value) => count(Math.round(value)),
    tokens: (value) => compact(value),
    hours: (value) => `${value < 10 ? value.toFixed(1) : Math.round(value)} h`
};

const TICK: Record<MetricUnit, (value: number) => string> = {
    usd: (value) => `$${compact(value)}`,
    count: (value) => compact(value),
    tokens: (value) => compact(value),
    hours: (value) => `${compact(value)}h`
};

const toneOf = (metric: Metric, change: number): string => {
    if(metric.better === 'either') return 'text-muted';

    return (change > 0) === (metric.better === 'up') ? 'text-live' : 'text-stop';
};

const WAVE = 'M0 60 C 12 52, 18 48, 26 56 S 40 70, 50 54 S 62 30, 72 46 S 88 66, 100 50';

const MetricCard = ({ metric, isLarge }: MetricCardProps) => {
    const total = metric.points.reduce((sum, value) => sum + value, 0);
    const change = metric.change;

    return (
        <section aria-label={metric.label} className={`flex min-w-0 flex-col gap-3 rounded-xl border border-line bg-panel p-4 ${isLarge ? 'h-[15.5rem]' : 'h-[13rem]'}`}>
            <header className='flex flex-col gap-0.5'>
                <h3 className='text-[12.5px] text-muted'>{metric.label}</h3>
                <p className='flex items-baseline gap-2'>
                    <span className='text-[26px] font-semibold leading-tight tracking-[-0.02em] text-foreground tabular-nums'>{FORMAT[metric.unit](total)}</span>
                    {change === null ? null : (
                        <span className={`flex items-center gap-0.5 text-[12.5px] tabular-nums ${toneOf(metric, change)}`}>
                            {change >= 0 ? <ArrowUpRight className='size-3.5' aria-hidden='true' /> : <ArrowDownRight className='size-3.5' aria-hidden='true' />}
                            {Math.abs(change).toFixed(1)}%
                        </span>
                    )}
                </p>
            </header>
            <div className='relative min-h-0 flex-1'>
                {total === 0 ? (
                    <>
                        <svg viewBox='0 0 100 100' preserveAspectRatio='none' aria-hidden='true' className='absolute inset-0 h-full w-full'>
                            <path d={WAVE} fill='none' stroke='var(--line)' strokeWidth='2' vectorEffect='non-scaling-stroke' />
                        </svg>
                        <span className='absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-line bg-panel px-2.5 py-0.5 text-[12px] text-muted'>No data</span>
                    </>
                ) : (
                    <TrendChart label={metric.label} points={metric.points} bucketMinutes={metric.bucketMinutes} format={FORMAT[metric.unit]} tick={TICK[metric.unit]} hasAxis={isLarge} />
                )}
            </div>
        </section>
    );
};

export default MetricCard;
