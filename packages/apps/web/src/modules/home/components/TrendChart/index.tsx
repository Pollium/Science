import { PointerEvent, useState } from 'react';

interface TrendChartProps{
    label: string;
    points: number[];
    bucketMinutes: number;
    format: (value: number) => string;
    tick: (value: number) => string;
    hasAxis: boolean;
}

const MINUTE_MS = 60_000;
const TICKS = 3;
const NICE = [1, 2, 2.5, 5, 10];
const PERCENT = 100;

const niceStep = (max: number): number => {
    const rough = max / TICKS;
    const power = 10 ** Math.floor(Math.log10(rough));

    return (NICE.find((factor) => factor * power >= rough) ?? 10) * power;
};

const timeOf = (index: number, count: number, bucketMinutes: number): string => {
    const at = new Date(Date.now() - (count - 1 - index) * bucketMinutes * MINUTE_MS);

    return at.toLocaleString('en', bucketMinutes < 60 * 24 / 4 ? { hour: 'numeric', minute: '2-digit' } : { weekday: 'short', hour: 'numeric' });
};

const TrendChart = ({ label, points, bucketMinutes, format, tick, hasAxis }: TrendChartProps) => {
    const [hover, setHover] = useState<number | null>(null);
    const step = niceStep(Math.max(...points));
    const top = step * TICKS;
    const ticks = Array.from({ length: TICKS + 1 }, (_, index) => index * step);
    const x = (index: number): number => index / (points.length - 1) * PERCENT;
    const y = (value: number): number => PERCENT - value / top * PERCENT;
    const line = points.map((value, index) => `${index === 0 ? 'M' : 'L'} ${x(index)} ${y(value)}`).join(' ');

    const track = (event: PointerEvent<HTMLDivElement>) => {
        const box = event.currentTarget.getBoundingClientRect();
        setHover(Math.round(Math.min(1, Math.max(0, (event.clientX - box.left) / box.width)) * (points.length - 1)));
    };

    return (
        <figure className={`relative h-full min-h-0 ${hasAxis ? 'pe-9' : ''}`}>
            <div className='relative h-full'>
                <svg viewBox='0 0 100 100' preserveAspectRatio='none' aria-hidden='true' className='absolute inset-0 h-full w-full overflow-visible'>
                    {hasAxis ? ticks.map((value) => <line key={value} x1='0' x2='100' y1={y(value)} y2={y(value)} stroke='var(--line)' strokeWidth='1' vectorEffect='non-scaling-stroke' />) : null}
                    <path d={`${line} L 100 100 L 0 100 Z`} fill='var(--series)' fillOpacity='0.1' />
                    <path d={line} fill='none' stroke='var(--series)' strokeWidth='2' strokeLinejoin='round' strokeLinecap='round' vectorEffect='non-scaling-stroke' />
                    {hover === null ? null : <line x1={x(hover)} x2={x(hover)} y1='0' y2='100' stroke='var(--muted)' strokeWidth='1' vectorEffect='non-scaling-stroke' />}
                </svg>
                {hover === null ? null : (
                    <>
                        <span className='pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-series ring-2 ring-panel' style={{ left: `${x(hover)}%`, top: `${y(points[hover])}%` }} />
                        <span className={`pointer-events-none absolute top-0 z-10 flex flex-col whitespace-nowrap rounded-lg border border-line bg-raised px-2.5 py-1.5 text-[12px] shadow-[0_8px_24px_rgba(0,0,0,0.12)] ${x(hover) > PERCENT / 2 ? '-translate-x-[calc(100%+10px)]' : 'translate-x-[10px]'}`} style={{ left: `${x(hover)}%` }}>
                            <span className='text-muted'>{timeOf(hover, points.length, bucketMinutes)}</span>
                            <span className='font-medium text-foreground tabular-nums'>{format(points[hover])}</span>
                        </span>
                    </>
                )}
                <div className='absolute inset-0 cursor-crosshair' onPointerMove={track} onPointerLeave={() => setHover(null)} />
            </div>
            {hasAxis ? (
                <span aria-hidden='true' className='pointer-events-none absolute inset-y-0 end-0 w-8'>
                    {ticks.map((value) => <span key={value} className='absolute end-0 -translate-y-1/2 text-[11px] text-faint tabular-nums' style={{ top: `${y(value)}%` }}>{tick(value)}</span>)}
                </span>
            ) : null}
            <table className='sr-only'>
                <caption>{label}</caption>
                <tbody>
                    {points.map((value, index) => <tr key={index}><th scope='row'>{timeOf(index, points.length, bucketMinutes)}</th><td>{format(value)}</td></tr>)}
                </tbody>
            </table>
        </figure>
    );
};

export default TrendChart;
