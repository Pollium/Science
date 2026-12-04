import Composer, { ComposerTurn } from '@/shared/components/Composer';
import MetricTile from '@/modules/home/components/MetricTile';
import ResumeCard from '@/modules/home/components/ResumeCard';
import WeekCard from '@/modules/home/components/WeekCard';
import { agents } from '@/mock/agents';
import { gateways, roleModels } from '@/mock/gateways';
import { ideaFilesOf } from '@/modules/ideas/utils/files';
import { modelLabel } from '@/shared/utils/models';
import { pipelines } from '@/mock/pipelines';
import { reviewItems } from '@/mock/reviews';
import { startIdea } from '@/modules/ideas/utils/lead';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const HomePage = () => {
    const navigate = useNavigate();
    const gateway = gateways[0];
    const [model, setModel] = useState(roleModels.find((entry) => entry.role === 'lead')?.model ?? gateway.models[0]);
    const running = pipelines.filter((pipeline) => pipeline.status !== 'done');
    const working = agents.filter((agent) => agent.status === 'working').length;
    const waiting = reviewItems.filter((item) => item.state === 'waiting').sort((left, right) => right.requestedAt.localeCompare(left.requestedAt));
    const hours = pipelines.reduce((sum, pipeline) => sum + pipeline.spend.computeHours, 0);

    const start = async (turn: ComposerTurn) => {
        const id = startIdea({ text: turn.text, files: await ideaFilesOf(turn.files) }, model);
        void navigate(`/ideas/${id}`);
    };

    return (
        <div className='min-h-0 flex-1 overflow-y-auto'>
            <div className='mx-auto flex min-h-full w-full max-w-5xl flex-col justify-center gap-8 px-4 py-10 sm:px-6 lg:py-14'>
                <div className='flex flex-col gap-10'>
                    <h1 className='heading-reveal text-center text-[30px] font-semibold tracking-[-0.02em] text-foreground sm:text-[36px]'>What do you want to research?</h1>
                    <Composer
                        placeholder='Describe an idea or attach your papers'
                        isFocused
                        choice={{ label: 'Model', value: model, options: gateway.models, labelOf: modelLabel, onChange: setModel }}
                        onSend={(turn) => void start(turn)}
                    />
                </div>
                <div className='flex flex-col gap-4 lg:h-50 lg:flex-row'>
                    <div className='min-w-0 flex-1'>{waiting[0] === undefined ? null : <ResumeCard item={waiting[0]} />}</div>
                    <div className='lg:w-2/5 lg:shrink-0'><WeekCard gateway={gateway} /></div>
                </div>
                <div className='grid grid-cols-2 gap-4 lg:grid-cols-4'>
                    <MetricTile label='Pipelines running' value={String(running.length)} to='/pipelines' />
                    <MetricTile label='Agents working' value={String(working)} total={String(agents.length)} to='/pipelines' />
                    <MetricTile label='Waiting for you' value={String(waiting.length)} to='/review' />
                    <MetricTile label='Compute hours' value={String(hours)} to='/clusters' />
                </div>
            </div>
        </div>
    );
};

export default HomePage;
