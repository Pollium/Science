import Bar from '@/shared/components/Bar';
import FleetPulse from '@/modules/home/components/FleetPulse';
import Group from '@/shared/components/Group';
import PipelineRow from '@/modules/pipelines/components/PipelineRow';
import ReviewRow from '@/modules/review/components/ReviewRow';
import Spotlight from '@/modules/home/components/Spotlight';
import Stat from '@/shared/components/Stat';
import { agents } from '@/mock/agents';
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
    const gateway = gateways[0];

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <Bar>
                <House className='size-4 text-muted' aria-hidden='true' />
                <h1 className='text-[13px] font-medium'>Home</h1>
            </Bar>
            <div className='min-h-0 flex-1 overflow-y-auto'>
                <div className='grid border-b border-line lg:grid-cols-2'>
                    <div className='grid grid-cols-2 gap-px border-line bg-line lg:border-e'>
                        <Stat label='Pipelines running' value={String(running.length)} />
                        <Stat label='Agents working' value={String(working)} total={String(agents.length)} />
                        <Stat label='Waiting for you' value={String(waiting.length)} />
                        <Stat label='Inference today' value={usd(gateway.costTodayUsd)} />
                    </div>
                    <Spotlight />
                </div>
                <div className='grid grid-cols-[minmax(0,1fr)] lg:grid-cols-2'>
                    <div className='flex min-w-0 flex-col border-line lg:border-e'>
                        <Group title='Waiting for you' count={waiting.length} tone='wait'>
                            <ul>{waiting.map((item) => <ReviewRow key={item.id} item={item} isSelected={false} onSelect={() => void navigate('/review')} />)}</ul>
                        </Group>
                        <Group title='In progress' count={running.length} tone='live'>
                            {running.map((pipeline) => <PipelineRow key={pipeline.id} pipeline={pipeline} />)}
                        </Group>
                    </div>
                    <FleetPulse />
                </div>
            </div>
        </div>
    );
};

export default HomePage;
