import { elapsed } from '@/shared/utils/format';
import { ScrollShadow } from '@heroui/react';
import { Agent } from '@science/contracts/agents/domain';
import { PipelineTask, TaskState } from '@science/contracts/tasks/domain';
import { Check, X } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';

interface TaskListProps{
    tasks: PipelineTask[];
    agents: Agent[];
    freshIds: string[];
    onSelectAgent: (agentId: string) => void;
}

const LATER_MS = 60 * 60_000;
const RESEARCHER = 'researcher';
const OPENING = 8;

const Glyph = ({ state }: { state: TaskState }) => {
    if(state === 'done') return <span className='grid size-4 shrink-0 place-items-center rounded-full bg-foreground/75 text-panel'><Check className='size-2.5' strokeWidth={3} /></span>;
    if(state === 'dropped') return <span className='grid size-4 shrink-0 place-items-center rounded-full border border-foreground/20 text-faint'><X className='size-2.5' strokeWidth={2.5} /></span>;
    if(state === 'active') return <span className='block size-4 shrink-0 rounded-full border-2 border-live/25 border-t-live motion-safe:animate-spin' />;

    return <span className='block size-4 shrink-0 rounded-full border border-foreground/25' />;
};

const TEXT: Record<TaskState, string> = {
    pending: 'text-foreground',
    active: 'text-foreground font-medium',
    done: 'text-muted line-through decoration-foreground/25',
    dropped: 'text-faint line-through decoration-foreground/20'
};

const TaskList = ({ tasks, agents, freshIds, onSelectAgent }: TaskListProps) => {
    const scroller = useRef<HTMLDivElement>(null);
    const nameOf = (id: string | null): string => id === RESEARCHER ? 'You' : agents.find((agent) => agent.id === id)?.name ?? 'Not given yet';
    const planAt = Math.min(...tasks.map((task) => Date.parse(task.addedAt)));

    useLayoutEffect(() => {
        const node = scroller.current;
        const first = node?.querySelector<HTMLElement>('[data-state="active"], [data-state="pending"]');
        if(node !== null && first !== null && first !== undefined) node.scrollTop = first.offsetTop - OPENING;
    }, []);

    return (
        <ScrollShadow ref={scroller} hideScrollBar size={28} className='relative min-h-0 flex-1 px-2'>
            <ol aria-label='Tasks of this pipeline' className='flex flex-col pb-2'>
                {tasks.map((task) => {
                    const isLater = Date.parse(task.addedAt) - planAt > LATER_MS;

                    return (
                        <li key={task.id} data-state={task.state} className={freshIds.includes(task.id) ? 'animate-enter' : ''}>
                            <button type='button' disabled={task.ownerId === null} onClick={() => task.ownerId === null ? undefined : onSelectAgent(task.ownerId)} className='flex w-full items-start gap-2.5 rounded-xl px-2 py-2 text-left transition-colors enabled:hover:bg-hover'>
                                <span className='mt-0.5 flex shrink-0'><Glyph state={task.state} /></span>
                                <span className='flex min-w-0 flex-col gap-0.5'>
                                    <span className={`text-[13px] leading-[1.45] ${TEXT[task.state]}`}>{task.title}</span>
                                    <span className='text-[12px] text-muted'>
                                        {nameOf(task.ownerId)}
                                        {isLater ? <span className='text-faint'> · added by {nameOf(task.addedById)} {elapsed(task.addedAt) === 'now' ? 'just now' : `${elapsed(task.addedAt)} ago`}</span> : null}
                                    </span>
                                    {task.note === '' ? null : <span className='text-[12px] leading-[1.45] text-faint'>{task.note}</span>}
                                </span>
                            </button>
                        </li>
                    );
                })}
            </ol>
        </ScrollShadow>
    );
};

export default TaskList;
