import { hostOf, runSummary, sourcesIn } from '@/modules/chats/utils/work';
import { ToolActivity } from '@science/contracts/chats/domain';

interface ToolsStepProps{
    activities: ToolActivity[];
}

const MAX_SOURCES = 8;

const ToolsStep = ({ activities }: ToolsStepProps) => {
    const isRunning = activities.some((activity) => activity.state === 'running');
    const label = runSummary(activities);
    const queries = activities.length > 1 ? activities.filter((activity) => activity.subject !== '').map((activity) => activity.subject) : [];
    const sources = sourcesIn(activities);
    const hidden = sources.length - MAX_SOURCES;

    return (
        <div className='flex flex-col gap-1'>
            <p className='break-words text-foreground'>{isRunning ? <span className='text-shimmer'>{label}</span> : label}</p>
            {queries.map((query) => <p key={query} className='line-clamp-2 break-words text-muted'>«{query}»</p>)}
            {sources.length === 0 ? null : (
                <ul className='mt-0.5 flex flex-col gap-1'>
                    {sources.slice(0, MAX_SOURCES).map((source) => (
                        <li key={source.url} className='flex min-w-0 items-baseline gap-2'>
                            <a href={source.url} target='_blank' rel='noreferrer' className='truncate text-foreground/80 hover:text-foreground hover:underline'>{source.title}</a>
                            <span className='shrink-0 text-[12px] text-faint'>{hostOf(source.url)}</span>
                        </li>
                    ))}
                    {hidden > 0 ? <li className='text-[12px] text-faint'>and {hidden} more</li> : null}
                </ul>
            )}
        </div>
    );
};

export default ToolsStep;
