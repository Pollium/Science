import { elapsed } from '@/shared/utils/format';
import { ScrollShadow } from '@heroui/react';
import { Agent, RESEARCHER } from '@science/contracts/agents/domain';
import { PipelineTask, TaskState } from '@science/contracts/tasks/domain';
import { ChevronDown, Circle, CircleCheck, CircleMinus, LoaderCircle, LucideIcon } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';

interface TaskListProps{
    tasks: PipelineTask[];
    agents: Agent[];
    freshIds: string[];
    openIds: string[];
    onToggle: (taskId: string) => void;
    onSelectAgent: (agentId: string) => void;
}

interface TaskRowProps{
    task: PipelineTask;
    nameOf: (id: string | null) => string;
    isOpen: boolean;
    isFresh: boolean;
    onToggle: (taskId: string) => void;
    onSelectAgent: (agentId: string) => void;
}

const OPENING = 8;
const NOTE_PATH = /(notes\/[\w./-]+\.md)/;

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

const NoteText = ({ note }: { note: string }) => (
    <p className='text-[12.5px] leading-[1.55] text-muted'>
        {note.split(NOTE_PATH).map((part, index) => index % 2 === 1 ? <code key={`${part}-${index}`} className='rounded-[5px] border border-line bg-band px-1.5 py-px text-[12px] text-foreground'>{part}</code> : part)}
    </p>
);

const TaskRow = ({ task, nameOf, isOpen, isFresh, onToggle, onSelectAgent }: TaskRowProps) => {
    const hasNote = task.note !== '';
    const owner = task.ownerId;
    const isPerson = owner !== null && owner !== RESEARCHER;
    const age = elapsed(task.addedAt);
    const noteId = `task-note-${task.id}`;

    const title = (
        <span className='flex min-w-0 flex-col gap-0.5'>
            <span aria-current={task.state === 'active' ? 'step' : undefined} className={`break-words text-[13.5px] leading-[1.45] ${isOpen ? '' : 'line-clamp-2'} ${TEXT[task.state]}`}>{task.title}</span>
            <span className='text-[12px] text-muted'>
                {isPerson && !hasNote ? <button type='button' onClick={() => onSelectAgent(owner)} className='hover:text-foreground hover:underline'>{nameOf(owner)}</button> : nameOf(owner)}
                {isOpen ? null : <span className='text-faint'> · {age}</span>}
            </span>
        </span>
    );

    return (
        <li data-state={task.state} className={`rounded-[10px] ${task.state === 'pending' ? 'opacity-70' : ''} ${task.state === 'active' ? 'bg-wait/[0.07]' : ''} ${isFresh ? 'animate-enter' : ''}`}>
            {hasNote ? (
                <button type='button' aria-expanded={isOpen} aria-controls={noteId} onClick={() => onToggle(task.id)} className={`grid w-full grid-cols-[1rem_minmax(0,1fr)_1rem] items-start gap-2.5 rounded-[10px] px-2 py-2 text-left transition-colors hover:bg-hover motion-reduce:transition-none ${isOpen ? 'bg-hover' : ''}`}>
                    <TaskIcon state={task.state} />
                    {title}
                    <ChevronDown aria-hidden='true' className={`mt-1 size-3.5 text-faint transition-transform duration-300 ease-emphasized motion-reduce:transition-none ${isOpen ? 'rotate-180 text-foreground' : ''}`} />
                </button>
            ) : (
                <div className='grid grid-cols-[1rem_minmax(0,1fr)_1rem] items-start gap-2.5 px-2 py-2'>
                    <TaskIcon state={task.state} />
                    {title}
                    <span aria-hidden='true' />
                </div>
            )}
            {hasNote ? (
                <div id={noteId} inert={!isOpen} className={`grid transition-[grid-template-rows] duration-300 ease-emphasized motion-reduce:transition-none ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                    <div className='min-h-0 overflow-hidden'>
                        <div className='flex flex-col gap-2 pb-3 ps-[2.125rem] pe-2'>
                            <NoteText note={task.note} />
                            <span className='text-[12px] text-faint'>
                                {isPerson ? <>Given to <button type='button' onClick={() => onSelectAgent(owner)} className='text-muted hover:text-foreground hover:underline'>{nameOf(owner)}</button>, added</> : 'Added'} by {nameOf(task.addedById)} {age === 'now' ? 'just now' : `${age} ago`}
                            </span>
                        </div>
                    </div>
                </div>
            ) : null}
        </li>
    );
};

const TaskList = ({ tasks, agents, freshIds, openIds, onToggle, onSelectAgent }: TaskListProps) => {
    const scroller = useRef<HTMLDivElement>(null);
    const nameOf = (id: string | null): string => id === RESEARCHER ? 'You' : agents.find((agent) => agent.id === id)?.name ?? 'Not given yet';

    useLayoutEffect(() => {
        const node = scroller.current;
        const first = node?.querySelector<HTMLElement>('[data-state="active"], [data-state="pending"]');
        if(node !== null && first !== null && first !== undefined) node.scrollTop = first.offsetTop - OPENING;
    }, []);

    return (
        <ScrollShadow ref={scroller} hideScrollBar size={32} className='relative mt-3 min-h-0'>
            <ol aria-label='Tasks of this pipeline' className='flex flex-col gap-0.5'>
                {tasks.map((task) => <TaskRow key={task.id} task={task} nameOf={nameOf} isOpen={openIds.includes(task.id)} isFresh={freshIds.includes(task.id)} onToggle={onToggle} onSelectAgent={onSelectAgent} />)}
            </ol>
        </ScrollShadow>
    );
};

export default TaskList;
