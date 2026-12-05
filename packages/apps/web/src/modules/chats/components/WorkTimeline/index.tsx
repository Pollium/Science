import ToolsStep from '@/modules/chats/components/ToolsStep';
import WorkRail from '@/modules/chats/components/WorkRail';
import WorkStepRow from '@/modules/chats/components/WorkStepRow';
import { THINKING } from '@/modules/chats/utils/work';
import { WorkStep } from '@science/contracts/chats/domain';

interface WorkTimelineProps{
    entries: WorkStep[];
    isThinking: boolean;
}

const keyOf = (entry: WorkStep, index: number): string => entry.kind === 'tools' ? entry.activities[0]?.id ?? `tools:${index}` : `note:${index}`;

const WorkTimeline = ({ entries, isThinking }: WorkTimelineProps) => (
    <WorkRail label='Every step'>
        {entries.map((entry, index) => (
            <WorkStepRow key={keyOf(entry, index)} entry={entry}>
                {entry.kind === 'note' ? <p className='whitespace-pre-line break-words leading-relaxed text-muted'>{entry.text}</p> : <ToolsStep activities={entry.activities} />}
            </WorkStepRow>
        ))}
        {isThinking ? (
            <WorkStepRow entry={null}>
                <span className='text-shimmer'>{THINKING}</span>
            </WorkStepRow>
        ) : null}
    </WorkRail>
);

export default WorkTimeline;
