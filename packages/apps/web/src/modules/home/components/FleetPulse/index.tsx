import MessageRow from '@/modules/pipelines/components/MessageRow';
import { agents } from '@/mock/agents';
import { liveMessages, messages } from '@/mock/messages';
import { pipelineById } from '@/mock/pipelines';
import { useReplay } from '@/shared/hooks/use-replay';
import StatusDot from '@/shared/components/StatusDot';
import { Link } from 'react-router-dom';

const SHOWN = 6;
const LIVE_EVERY_MS = 7_000;

const FleetPulse = () => {
    const live = useReplay(liveMessages, LIVE_EVERY_MS);
    const recent = [...messages, ...live].sort((left, right) => right.at.localeCompare(left.at)).slice(0, SHOWN);

    return (
        <section className='flex min-h-0 flex-col'>
            <h2 className='flex h-11 shrink-0 items-center gap-2 border-b border-line px-4 text-[13px] font-medium'>
                Across the fleet
                <StatusDot tone='live' isPulsing />
            </h2>
            <ul className='divide-y divide-line'>
                {recent.map((message) => {
                    const pipeline = pipelineById(message.pipelineId);

                    return (
                        <li key={message.id}>
                            <Link to={`/pipelines/${message.pipelineId}`} className='flex items-center gap-1.5 px-4 pt-3 text-[11.5px] text-faint hover:text-foreground'>
                                <span className='size-2 rounded-[3px]' style={{ backgroundColor: pipeline?.color }} aria-hidden='true' />
                                <span className='truncate'>{pipeline?.title}</span>
                            </Link>
                            <ul><MessageRow message={message} agents={agents} isFresh={live.some((entry) => entry.id === message.id)} /></ul>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
};

export default FleetPulse;
