import TaskList, { TaskIcon } from '@/modules/pipelines/components/TaskList';
import Composer, { ComposerTurn } from '@/shared/components/Composer';
import ViewTabs from '@/shared/components/ViewTabs';
import { Agent } from '@science/contracts/agents/domain';
import { PipelineTask } from '@science/contracts/tasks/domain';
import { ChevronRight, Plus } from 'lucide-react';
import { KeyboardEvent, useState } from 'react';

interface TasksPanelProps{
    tasks: PipelineTask[];
    agents: Agent[];
    freshIds: string[];
    isFolded: boolean;
    onFold: (isFolded: boolean) => void;
    onSelectAgent: (agentId: string) => void;
    onAdd: (title: string, ownerId: string | null) => void;
}

type TaskFilter = 'all' | 'open' | 'done';

const ORCHESTRATOR_DECIDES = 'Orchestrator decides';
const PERCENT = 100;
const FILTERS: { id: TaskFilter; label: string }[] = [{ id: 'all', label: 'All' }, { id: 'open', label: 'Open' }, { id: 'done', label: 'Done' }];

const isShown = (task: PipelineTask, filter: TaskFilter): boolean => {
    if(filter === 'all') return true;

    return filter === 'done' ? task.state === 'done' : task.state === 'pending' || task.state === 'active';
};

const TasksPanel = ({ tasks, agents, freshIds, isFolded, onFold, onSelectAgent, onAdd }: TasksPanelProps) => {
    const [assignee, setAssignee] = useState(ORCHESTRATOR_DECIDES);
    const [isAdding, setAdding] = useState(false);
    const [filter, setFilter] = useState<TaskFilter>('all');
    const [openIds, setOpenIds] = useState<string[]>([]);
    const done = tasks.filter((task) => task.state === 'done').length;
    const counted = tasks.filter((task) => task.state !== 'dropped').length;
    const current = tasks.find((task) => task.state === 'active');
    const shown = tasks.filter((task) => isShown(task, filter));
    const withNotes = shown.filter((task) => task.note !== '').map((task) => task.id);
    const isEveryOpen = withNotes.length > 0 && withNotes.every((id) => openIds.includes(id));
    const people = agents.filter((agent) => agent.status !== 'planned' && agent.role !== 'orchestrator').map((agent) => agent.name);

    const add = (turn: ComposerTurn) => {
        onAdd(turn.text, agents.find((agent) => agent.name === assignee)?.id ?? null);
        setAdding(false);
    };

    const toggle = (taskId: string) => setOpenIds((ids) => ids.includes(taskId) ? ids.filter((id) => id !== taskId) : [...ids, taskId]);

    const toggleAll = () => setOpenIds((ids) => isEveryOpen ? ids.filter((id) => !withNotes.includes(id)) : [...new Set([...ids, ...withNotes])]);

    const leave = (event: KeyboardEvent<HTMLDivElement>) => {
        if(event.key === 'Escape') setAdding(false);
    };

    return (
        <section aria-label='Tasks' className='flex min-h-0 flex-col'>
            <div className='flex shrink-0 items-center justify-between gap-2'>
                <button type='button' aria-expanded={!isFolded} onClick={() => onFold(!isFolded)} className='flex shrink-0 items-baseline gap-2 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground/40'>
                    <span className='text-[15px] font-medium text-foreground'>Tasks</span>
                    <span className='text-[13px] text-muted tabular-nums'>{done} of {counted}</span>
                    <ChevronRight aria-hidden='true' className={`size-3.5 shrink-0 self-center text-muted transition-transform motion-reduce:transition-none ${isFolded ? '' : 'rotate-90'}`} />
                </button>
                {isFolded ? null : <ViewTabs value={filter} options={FILTERS} onChange={setFilter} />}
            </div>
            {isFolded ? (
                current === undefined ? null : (
                    <div className='mt-2 flex items-start gap-2'>
                        <TaskIcon state='active' />
                        <span className='min-w-0 flex-1 break-words text-[13px] text-muted'>{current.title}</span>
                    </div>
                )
            ) : (
                <>
                    <div role='progressbar' aria-label='Tasks done' aria-valuemin={0} aria-valuemax={counted} aria-valuenow={done} className='mt-2.5 h-0.5 shrink-0 overflow-hidden rounded-full bg-foreground/10'>
                        <div className='h-full rounded-full bg-live transition-[width] duration-500 motion-reduce:transition-none' style={{ width: `${counted === 0 ? 0 : Math.round(done / counted * PERCENT)}%` }} />
                    </div>
                    <TaskList tasks={shown} agents={agents} freshIds={freshIds} openIds={openIds} onToggle={toggle} onSelectAgent={onSelectAgent} />
                    <div className='mt-3 shrink-0' onKeyDown={leave}>
                        {isAdding ? (
                            <Composer placeholder='Add a task for the fleet…' isFocused choice={{ label: 'Give it to', value: assignee, options: [ORCHESTRATOR_DECIDES, ...people], onChange: setAssignee }} onSend={add} />
                        ) : (
                            <div className='flex items-center justify-between gap-3'>
                                <button type='button' onClick={() => setAdding(true)} className='flex h-7 items-center gap-2 text-[13px] text-muted transition-colors hover:text-foreground'>
                                    <Plus className='size-4' aria-hidden='true' />
                                    Add a task
                                </button>
                                {withNotes.length === 0 ? null : <button type='button' onClick={toggleAll} className='h-7 text-[12px] text-muted transition-colors hover:text-foreground'>{isEveryOpen ? 'Close all' : 'Open all'}</button>}
                            </div>
                        )}
                    </div>
                </>
            )}
        </section>
    );
};

export default TasksPanel;
