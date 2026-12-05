import TaskList from '@/modules/pipelines/components/TaskList';
import Composer, { ComposerTurn } from '@/shared/components/Composer';
import { Agent } from '@science/contracts/agents/domain';
import { PipelineTask } from '@science/contracts/tasks/domain';
import { ChevronDown, Plus } from 'lucide-react';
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

const ORCHESTRATOR_DECIDES = 'Orchestrator decides';
const CARD = 'rounded-2xl bg-raised shadow-[0_0_0_1px_var(--line),0_24px_48px_-20px_rgba(0,0,0,0.35)]';

const TasksPanel = ({ tasks, agents, freshIds, isFolded, onFold, onSelectAgent, onAdd }: TasksPanelProps) => {
    const [assignee, setAssignee] = useState(ORCHESTRATOR_DECIDES);
    const [isAdding, setAdding] = useState(false);
    const done = tasks.filter((task) => task.state === 'done').length;
    const counted = tasks.filter((task) => task.state !== 'dropped').length;
    const people = agents.filter((agent) => agent.status !== 'planned' && agent.role !== 'orchestrator').map((agent) => agent.name);
    const share = counted === 0 ? 0 : (done / counted) * 100;

    const add = (turn: ComposerTurn) => {
        onAdd(turn.text, agents.find((agent) => agent.name === assignee)?.id ?? null);
        setAdding(false);
    };

    const leave = (event: KeyboardEvent<HTMLDivElement>) => {
        if(event.key === 'Escape') setAdding(false);
    };

    if(isFolded){
        return (
            <button type='button' onClick={() => onFold(false)} className={`flex h-8 w-fit items-center gap-2 ps-3 pe-2.5 text-[12.5px] transition-colors hover:bg-band ${CARD} rounded-full`}>
                <span className='font-medium text-foreground'>Tasks</span>
                <span className='text-muted tabular-nums'>{done} of {counted}</span>
                <ChevronDown className='size-3.5 text-muted' aria-hidden='true' />
            </button>
        );
    }

    return (
        <section aria-label='Tasks' className={`flex min-h-0 w-full flex-1 flex-col overflow-hidden ${CARD}`}>
            <header className='flex h-12 shrink-0 items-center gap-3 ps-4 pe-2'>
                <span className='text-[14px] font-semibold tracking-[-0.01em]'>Tasks</span>
                <span className='text-[12.5px] text-muted tabular-nums'>{done} of {counted}</span>
                <span className='h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-foreground/[0.08]'>
                    <span className='block h-full rounded-full bg-foreground/60 transition-[width] duration-500' style={{ width: `${share}%` }} />
                </span>
                <button type='button' onClick={() => onFold(true)} aria-label='Fold' title='Fold' className='grid size-7 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-hover hover:text-foreground'>
                    <ChevronDown className='size-4 rotate-180' aria-hidden='true' />
                </button>
            </header>
            <TaskList tasks={tasks} agents={agents} freshIds={freshIds} onSelectAgent={onSelectAgent} />
            <div className='shrink-0 p-2' onKeyDown={leave}>
                {isAdding ? (
                    <Composer placeholder='Add a task for the fleet…' isFocused choice={{ label: 'Give it to', value: assignee, options: [ORCHESTRATOR_DECIDES, ...people], onChange: setAssignee }} onSend={add} />
                ) : (
                    <button type='button' onClick={() => setAdding(true)} className='flex h-8 w-full items-center gap-2 rounded-lg px-2 text-[12.5px] text-muted transition-colors hover:bg-hover hover:text-foreground'>
                        <Plus className='size-3.5' aria-hidden='true' />
                        Add a task
                    </button>
                )}
            </div>
        </section>
    );
};

export default TasksPanel;
