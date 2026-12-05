import WorkTimeline from '@/modules/chats/components/WorkTimeline';
import { useLiveSeconds } from '@/modules/chats/hooks/use-live-seconds';
import { THINKING, activitiesOf, activityLabel, entriesOf, otherRuns, runSummary, runningOf, stepCount } from '@/modules/chats/utils/work';
import Collapse from '@/shared/components/Collapse';
import { WorkStep } from '@science/contracts/chats/domain';
import { Check, ChevronRight, Loader2 } from 'lucide-react';
import { useState } from 'react';

interface WorkTraceProps{
    work: WorkStep[];
    isLive: boolean;
    startedAt: string;
}

const WorkTrace = ({ work, isLive, startedAt }: WorkTraceProps) => {
    const [chosen, setChosen] = useState<boolean | null>(null);
    const seconds = useLiveSeconds(isLive, startedAt);
    const entries = entriesOf(work);
    const activities = activitiesOf(work);
    const running = runningOf(activities);
    const isThinking = isLive && running === undefined;
    const isOpen = chosen ?? isLive;

    if(activities.length === 0){
        if(entries.length === 0) return isLive ? <span role='status' className='text-shimmer text-[13px]'>{THINKING}</span> : null;

        return (
            <section aria-label='What the lead did' className='flex flex-col gap-2'>
                <WorkTimeline entries={entries} isThinking={isThinking} />
            </section>
        );
    }

    const label = running !== undefined ? activityLabel(running) : isLive ? THINKING : runSummary(activities);
    const names = isLive ? [] : otherRuns(activities, label);

    return (
        <section aria-label='What the lead did' className='flex flex-col gap-2'>
            <button
                type='button'
                aria-expanded={isOpen}
                onClick={() => setChosen(!isOpen)}
                className='flex min-w-0 max-w-full items-center gap-2 self-start rounded-md text-[13px] text-muted transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground motion-reduce:transition-none'
            >
                <span className='grid size-4 shrink-0 place-items-center'>
                    {isLive ? <Loader2 className='size-3.5 animate-spin motion-reduce:animate-none' aria-hidden='true' /> : <Check className='size-3.5' aria-hidden='true' />}
                </span>
                {isLive ? <span className='text-shimmer min-w-0 truncate text-left'>{label}</span> : <span className='min-w-0 truncate text-left'>{label}</span>}
                {isLive ? <span className='shrink-0 tabular-nums'>· {stepCount(activities.length)}{seconds > 0 ? ` · ${seconds} s` : ''}</span> : null}
                {names.length === 0 ? null : <span className='min-w-0 flex-1 truncate text-left'>· {names.join(', ')}</span>}
                <ChevronRight className={`size-3.5 shrink-0 transition-transform motion-reduce:transition-none ${isOpen ? 'rotate-90' : ''}`} aria-hidden='true' />
            </button>
            <Collapse isOpen={isOpen}>
                <div className='pt-1'>
                    <WorkTimeline entries={entries} isThinking={isThinking} />
                </div>
            </Collapse>
        </section>
    );
};

export default WorkTrace;
