import { elapsed } from '@/shared/utils/format';
import { ScrollShadow } from '@heroui/react';
import { Agent } from '@science/contracts/agents/domain';
import { PipelineTask, TaskState } from '@science/contracts/tasks/domain';
import { Circle, CircleCheck, CircleMinus, LoaderCircle, LucideIcon } from 'lucide-react';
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

const ICON: Record<TaskState, { icon: LucideIcon; className: string }> = {
    done: { icon: CircleCheck, className: 'fill-live text-panel' },
    active: { icon: LoaderCircle, className: 'text-wait motion-safe:animate-spin' },
    pending: { icon: Circle, className: 'text-foreground/25' },
    dropped: { icon: CircleMinus, className: 'text-foreground/25' }
};

const TEXT: Record<TaskState, string> = {
    pending: 'text-foreground',
    active: 'font-medium text-foreground',
    done: 'text-muted',
    dropped: 'text-faint line-through decoration-foreground/20'
};

export const TaskIcon = ({ state }: { state: TaskState }) => {
    const { icon: Icon, className } = ICON[state];

    return <Icon aria-hidden='true' className={`mt-0.5 size-4 shrink-0 ${className}`} />;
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
        <ScrollShadow ref={scroller} hideScrollBar size={32} className='relative mt-3 min-h-0'>
            <ol aria-label='Tasks of this pipeline' className='flex flex-col'>
                {tasks.map((task, index) => {
                    const isLater = Date.parse(task.addedAt) - planAt > LATER_MS;
                    const owner = task.ownerId;

                    return (
                        <li key={task.id} data-state={task.state} className={`relative flex gap-2.5 pb-3 last:pb-0 ${task.state === 'pending' ? 'opacity-70' : ''} ${freshIds.includes(task.id) ? 'animate-enter' : ''}`}>
                            {index === tasks.length - 1 ? null : <span aria-hidden='true' className={`absolute bottom-0 left-2 top-5 w-px ${task.state === 'done' ? 'bg-live/40' : 'bg-foreground/10'}`} />}
                            <TaskIcon state={task.state} />
                            <div className='flex min-w-0 flex-1 flex-col gap-0.5'>
                                <span aria-current={task.state === 'active' ? 'step' : undefined} className={`break-words text-[13.5px] leading-[1.45] ${TEXT[task.state]}`}>{task.title}</span>
                                <span className='text-[12px] text-muted'>
                                    {owner === null || owner === RESEARCHER ? nameOf(owner) : <button type='button' onClick={() => onSelectAgent(owner)} className='hover:text-foreground hover:underline'>{nameOf(owner)}</button>}
                                    {isLater ? <span className='text-faint'> · added by {nameOf(task.addedById)} {elapsed(task.addedAt) === 'now' ? 'just now' : `${elapsed(task.addedAt)} ago`}</span> : null}
                                </span>
                                {task.note === '' ? null : <span className='text-[12px] leading-[1.45] text-faint'>{task.note}</span>}
                            </div>
                        </li>
                    );
                })}
            </ol>
        </ScrollShadow>
    );
};

export default TaskList;
