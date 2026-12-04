import Bar from '@/shared/components/Bar';
import FleetPulse from '@/modules/home/components/FleetPulse';
import PipelineRow from '@/modules/pipelines/components/PipelineRow';
import ReviewRow from '@/modules/review/components/ReviewRow';
import Spotlight from '@/modules/home/components/Spotlight';
import Stat from '@/shared/components/Stat';
import { agents } from '@/mock/agents';
import { clusters } from '@/mock/clusters';
import { gateways } from '@/mock/gateways';
import { pipelines } from '@/mock/pipelines';
import { reviewItems } from '@/mock/reviews';
import { usd } from '@/shared/utils/format';
import { House } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const HomePage = () => {
    const navigate = useNavigate();
    const running = pipelines.filter((pipeline) => pipeline.status !== 'done');
    const working = agents.filter((agent) => agent.status === 'working').length;
    const waiting = reviewItems.filter((item) => item.state === 'waiting');
    const gpus = clusters.filter((cluster) => cluster.status !== 'offline').reduce((sum, cluster) => sum + cluster.gpus.reduce((total, gpu) => total + gpu.count, 0), 0);

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <Bar>
                <House className='size-4 text-muted' aria-hidden='true' />
                <h1 className='text-[13px] font-medium'>Home</h1>
            </Bar>
            <div className='min-h-0 flex-1 overflow-y-auto'>
                <Spotlight />
                <div className='grid grid-cols-2 border-b border-line lg:grid-cols-4'>
                    <Stat label='Pipelines' value={String(running.length)} detail={`${pipelines.length - running.length} finished this month`} />
                    <Stat label='Agents working' value={String(working)} detail={`of ${agents.length} across every fleet`} />
                    <Stat label='Waiting for you' value={String(waiting.length)} detail='questions, figures and papers' />
                    <Stat label='Spend today' value={usd(gateways[0].costTodayUsd)} detail={`${gpus} GPUs online`} />
                </div>
                <div className='grid grid-cols-[minmax(0,1fr)] xl:grid-cols-[minmax(0,1fr)_26rem]'>
                    <div className='flex min-w-0 flex-col border-line xl:border-e'>
                        <section>
                            <h2 className='flex h-11 items-center gap-2 border-b border-line px-4 text-[13px] font-medium'>Waiting for you <span className='font-normal text-faint'>{waiting.length}</span></h2>
                            <ul>{waiting.map((item) => <ReviewRow key={item.id} item={item} isSelected={false} onSelect={() => void navigate('/review')} />)}</ul>
                        </section>
                        <section>
                            <h2 className='flex h-11 items-center gap-2 border-b border-line px-4 text-[13px] font-medium'>In progress <span className='font-normal text-faint'>{running.length}</span></h2>
                            {running.map((pipeline) => <PipelineRow key={pipeline.id} pipeline={pipeline} />)}
                        </section>
                    </div>
                    <FleetPulse />
                </div>
            </div>
        </div>
    );
};

export default HomePage;
