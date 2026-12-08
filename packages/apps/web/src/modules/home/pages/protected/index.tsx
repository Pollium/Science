import Bar from '@/shared/components/Bar';
import Highlight from '@/modules/home/components/Highlight';
import LinkColumn from '@/modules/home/components/LinkColumn';
import MetricCard from '@/modules/home/components/MetricCard';
import NewChat from '@/modules/chats/components/NewChat';
import SelectField from '@/shared/components/SelectField';
import StatusText from '@/shared/components/StatusText';
import { AnalyticsRange } from '@science/contracts/analytics/domain';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { STATUS_LABEL, STATUS_TONE } from '@/modules/pipelines/utils/labels';
import { elapsed } from '@/shared/utils/format';
import { useRecents } from '@/app/navigation/recents';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { analyticsRoutes } from '@science/contracts/analytics/routes';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { reviewRoutes } from '@science/contracts/reviews/routes';
import { useState } from 'react';

const ROWS = 5;
const ACTIVITY_MS = 10_000;
const RANGES: AnalyticsRange[] = ['24h', '7d'];
const RANGE_LABEL: Record<AnalyticsRange, string> = { '24h': 'Last 24 hours', '7d': 'Last 7 days' };
const LARGE = 2;

const isRange = (value: string): value is AnalyticsRange => RANGES.some((range) => range === value);

const HomePage = () => {
    const recents = useRecents();
    const [range, setRange] = useState<AnalyticsRange>('24h');
    const open = (useQuery(pipelineRoutes.list).data ?? []).filter((pipeline) => pipeline.status !== 'done');
    const waiting = (useQuery(reviewRoutes.list).data ?? []).filter((item) => item.state === 'waiting').sort((left, right) => right.requestedAt.localeCompare(left.requestedAt));
    const metrics = useQuery(analyticsRoutes.metrics, { query: { range } }).data ?? [];
    const activity = useQuery(analyticsRoutes.activity, {}, { pollMs: ACTIVITY_MS }).data;
    const workingIn = new Map((activity?.pipelines ?? []).map((entry) => [entry.pipelineId, entry.working]));
    const asideOf = (pipeline: Pipeline) => {
        const working = workingIn.get(pipeline.id) ?? 0;

        return pipeline.status === 'running' && working > 0 ? <StatusText tone='live'>{working} working</StatusText> : <StatusText tone={STATUS_TONE[pipeline.status]}>{STATUS_LABEL[pipeline.status]}</StatusText>;
    };

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <Bar />
            <div className='min-h-0 flex-1 overflow-y-auto'>
                <div className='mx-auto flex w-full max-w-5xl flex-col gap-12 px-4 pb-16 sm:px-6'>
                    <div className='pt-[12vh] lg:pt-[18vh]'>
                        <NewChat />
                    </div>

                    <div className='grid gap-8 md:grid-cols-3 md:gap-6'>
                        <LinkColumn
                            title='Pipelines'
                            to='/pipelines'
                            empty='No pipeline is running.'
                            rows={open.slice(0, ROWS).map((pipeline) => ({ to: `/pipelines/${pipeline.id}`, children: pipeline.title, aside: asideOf(pipeline) }))}
                        />
                        <LinkColumn
                            title='Waiting for you'
                            to='/review'
                            empty='Nothing is waiting for you.'
                            rows={waiting.slice(0, ROWS).map((item) => ({ to: `/pipelines/${item.pipelineId}?tab=review`, children: item.title, aside: <span className='text-faint tabular-nums'>{elapsed(item.requestedAt)}</span> }))}
                        />
                        <LinkColumn
                            title='Recents'
                            empty='The places you open show up here.'
                            rows={recents.slice(0, ROWS).map((recent) => ({ to: recent.to, children: recent.section === '' ? recent.name : <><span className='font-normal text-muted'>{recent.section} / </span>{recent.name}</> }))}
                        />
                    </div>

                    {waiting[0] === undefined ? null : <Highlight item={waiting[0]} waiting={waiting.length} />}

                    <section aria-label='Analytics' className='flex flex-col gap-3'>
                        <div className='flex items-center justify-between gap-3'>
                            <div className='flex min-w-0 items-baseline gap-3'>
                                <h2 className='text-[17px] font-semibold tracking-[-0.01em]'>Analytics</h2>
                                {activity === null || activity === undefined ? null : <span className='text-[13px] tabular-nums'><StatusText tone={activity.working > 0 ? 'live' : 'idle'}>{activity.working} {activity.working === 1 ? 'agent' : 'agents'} working now</StatusText></span>}
                            </div>
                            <SelectField label='Time range' value={range} options={RANGES} labelOf={(option) => isRange(option) ? RANGE_LABEL[option] : option} onChange={(option) => { if(isRange(option)) setRange(option); }} />
                        </div>
                        <div className='grid gap-3 md:grid-cols-2'>
                            {metrics.slice(0, LARGE).map((metric) => <MetricCard key={metric.id} metric={metric} isLarge />)}
                        </div>
                        <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
                            {metrics.slice(LARGE).map((metric) => <MetricCard key={metric.id} metric={metric} isLarge={false} />)}
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
};

export default HomePage;
