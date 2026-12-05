import Composer, { ComposerTurn } from '@/shared/components/Composer';
import Highlight from '@/modules/home/components/Highlight';
import LinkColumn from '@/modules/home/components/LinkColumn';
import MetricCard from '@/modules/home/components/MetricCard';
import SelectField from '@/shared/components/SelectField';
import StatusText from '@/shared/components/StatusText';
import { AnalyticsRange } from '@science/contracts/analytics/domain';
import { STATUS_LABEL, STATUS_TONE } from '@/modules/pipelines/utils/labels';
import { elapsed } from '@/shared/utils/format';
import { gateways, roleModels } from '@/mock/gateways';
import { ideaFilesOf } from '@/modules/ideas/utils/files';
import { metricsOf } from '@/mock/analytics';
import { modelLabel } from '@/shared/utils/models';
import { pipelines } from '@/mock/pipelines';
import { reviewItems } from '@/mock/reviews';
import { startIdea } from '@/modules/ideas/utils/lead';
import { useRecents } from '@/app/navigation/recents';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const ROWS = 5;
const RANGES: AnalyticsRange[] = ['24h', '7d'];
const RANGE_LABEL: Record<AnalyticsRange, string> = { '24h': 'Last 24 hours', '7d': 'Last 7 days' };
const LARGE = 2;

const isRange = (value: string): value is AnalyticsRange => RANGES.some((range) => range === value);

const HomePage = () => {
    const navigate = useNavigate();
    const gateway = gateways[0];
    const recents = useRecents();
    const [model, setModel] = useState(roleModels.find((entry) => entry.role === 'lead')?.model ?? gateway.models[0]);
    const [range, setRange] = useState<AnalyticsRange>('24h');
    const open = pipelines.filter((pipeline) => pipeline.status !== 'done');
    const waiting = reviewItems.filter((item) => item.state === 'waiting').sort((left, right) => right.requestedAt.localeCompare(left.requestedAt));
    const metrics = metricsOf(range);

    const start = async (turn: ComposerTurn) => {
        const id = startIdea({ text: turn.text, files: await ideaFilesOf(turn.files) }, model);
        void navigate(`/ideas/${id}`);
    };

    return (
        <div className='min-h-0 flex-1 overflow-y-auto'>
            <div className='mx-auto flex w-full max-w-5xl flex-col gap-12 px-4 pb-16 pt-12 sm:px-6 lg:pt-16'>
                <div className='flex flex-col gap-8'>
                    <h1 className='heading-reveal text-center text-[30px] font-semibold tracking-[-0.025em] text-foreground sm:text-[36px]'>What do you want to research?</h1>
                    <Composer
                        placeholder='Describe an idea or attach your papers'
                        isFocused
                        choice={{ label: 'Model', value: model, options: gateway.models, labelOf: modelLabel, onChange: setModel }}
                        onSend={(turn) => void start(turn)}
                    />
                </div>

                <div className='grid gap-8 md:grid-cols-3 md:gap-6'>
                    <LinkColumn
                        title='Pipelines'
                        to='/pipelines'
                        empty='No pipeline is running.'
                        rows={open.slice(0, ROWS).map((pipeline) => ({ to: `/pipelines/${pipeline.id}`, children: pipeline.title, aside: <StatusText tone={STATUS_TONE[pipeline.status]}>{STATUS_LABEL[pipeline.status]}</StatusText> }))}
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
                        <h2 className='text-[17px] font-semibold tracking-[-0.01em]'>Analytics</h2>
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
    );
};

export default HomePage;
