import { Gateway, UsageDay } from '@science/contracts/gateways/domain';
import { usd } from '@/shared/utils/format';
import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface Day{
    label: string;
    usage: UsageDay | undefined;
    isToday: boolean;
}

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const RING = 10;
const CIRCLE = 2 * Math.PI * RING;
const PERCENT = 100;

const Ring = ({ ratio }: { ratio: number }) => (
    <svg viewBox='0 0 24 24' className='size-6 -rotate-90' aria-hidden='true'>
        <circle cx='12' cy='12' r={RING} fill='none' strokeWidth='2.5' className='stroke-foreground/[0.12]' />
        <circle cx='12' cy='12' r={RING} fill='none' strokeWidth='2.5' strokeLinecap='round' strokeDasharray={CIRCLE} strokeDashoffset={CIRCLE * (1 - Math.min(1, ratio))} className='stroke-foreground' />
    </svg>
);

const Mark = ({ day, budget }: { day: Day; budget: number }) => {
    if(day.isToday) return <Ring ratio={(day.usage?.costUsd ?? 0) / budget} />;
    if(day.usage === undefined) return <span className='size-6 rounded-full border border-dashed border-foreground/15' />;

    return <span className={`size-6 rounded-full ${day.usage.costUsd > 0 ? 'bg-foreground' : 'bg-foreground/[0.08]'}`} />;
};

const WeekCard = ({ gateway }: { gateway: Gateway }) => {
    const days: Day[] = WEEKDAYS.map((label, index) => ({ label, usage: gateway.week[index], isToday: index === gateway.week.length - 1 }));
    const total = gateway.week.reduce((sum, day) => sum + day.costUsd, 0);
    const change = Math.round((total / gateway.lastWeekCostUsd - 1) * PERCENT);
    const line = change >= 0 ? `${change}% more than last week` : `${-change}% less than last week`;

    return (
        <Link to='/gateways' aria-label={`This week, ${usd(total)} of inference, ${line}`} className='grid h-full min-w-0 grid-cols-[minmax(0,1fr)_auto] grid-rows-[auto_1fr_auto_auto] items-center gap-x-2 gap-y-1 rounded-3xl bg-foreground/[0.04] p-5 transition-colors motion-reduce:transition-none hover:bg-foreground/[0.07]'>
            <span className='col-start-1 self-start text-[12px] text-muted'>This week</span>
            <ol aria-hidden='true' className='col-span-2 col-start-1 flex items-end justify-between gap-1 self-end pb-3'>
                {days.map((day, index) => (
                    <li key={index} className='flex flex-col items-center gap-1.5'>
                        <Mark day={day} budget={gateway.dailyBudgetUsd} />
                        <span className={`text-[11px] ${day.isToday ? 'font-semibold text-foreground' : 'text-muted'}`}>{day.label}</span>
                    </li>
                ))}
            </ol>
            <span className='col-start-1 text-[20px] font-semibold leading-tight tracking-tight text-foreground tabular-nums'>{usd(total)} of inference</span>
            <span className='col-start-1 truncate text-[13px] text-muted'>{line}</span>
            <ChevronRight className='col-start-2 row-start-4 size-3.5 text-muted' aria-hidden='true' />
        </Link>
    );
};

export default WeekCard;
