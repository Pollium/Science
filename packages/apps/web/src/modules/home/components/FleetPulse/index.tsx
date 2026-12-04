import PipelineSwatch from '@/shared/components/PipelineSwatch';
import { agents } from '@/mock/agents';
import { liveMessages, messages } from '@/mock/messages';
import { pipelineById } from '@/mock/pipelines';
import { useReplay } from '@/shared/hooks/use-replay';
import { elapsed } from '@/shared/utils/format';
import { Link } from 'react-router-dom';

const SHOWN = 10;
const LIVE_EVERY_MS = 7_000;

const FleetPulse = () => {
    const live = useReplay(liveMessages, LIVE_EVERY_MS);
    const recent = [...messages, ...live].sort((left, right) => right.at.localeCompare(left.at)).slice(0, SHOWN);

    return (
        <section className='flex min-h-0 flex-col'>
            <h2 className='flex h-9 shrink-0 items-center gap-2 border-b border-line bg-band px-4 text-[13px] font-medium'>
                Across the fleet
                <span className='text-[12px] font-normal text-live'>Live</span>
            </h2>
            <ul>
                {recent.map((message) => {
                    const pipeline = pipelineById(message.pipelineId);
                    const from = agents.find((agent) => agent.id === message.fromId);
                    if(pipeline === undefined || from === undefined) return null;

                    return (
                        <li key={message.id} className={live.some((entry) => entry.id === message.id) ? 'animate-enter' : ''}>
                            <Link to={`/pipelines/${pipeline.id}`} className='flex h-11 items-center gap-2 border-b border-line px-4 text-[13px] transition-colors hover:bg-hover'>
                                <PipelineSwatch color={pipeline.color} title={pipeline.title} />
                                <span className={`shrink-0 font-medium ${message.kind === 'objection' ? 'text-stop' : 'text-foreground'}`}>{from.name}</span>
                                <span className='min-w-0 flex-1 truncate text-muted'>{message.body}</span>
                                <span className='w-8 shrink-0 text-right text-[12px] text-faint tabular-nums'>{elapsed(message.at)}</span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
};

export default FleetPulse;
