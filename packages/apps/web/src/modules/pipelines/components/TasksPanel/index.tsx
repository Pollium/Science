import TaskList, { TaskIcon } from '@/modules/pipelines/components/TaskList';
import Composer, { ComposerTurn } from '@/shared/components/Composer';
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

const ORCHESTRATOR_DECIDES = 'Orchestrator decides';

const TasksPanel = ({ tasks, agents, freshIds, isFolded, onFold, onSelectAgent, onAdd }: TasksPanelProps) => {
    const [assignee, setAssignee] = useState(ORCHESTRATOR_DECIDES);
    const [isAdding, setAdding] = useState(false);
    const done = tasks.filter((task) => task.state === 'done').length;
    const counted = tasks.filter((task) => task.state !== 'dropped').length;
    const current = tasks.find((task) => task.state === 'active');
    const people = agents.filter((agent) => agent.status !== 'planned' && agent.role !== 'orchestrator').map((agent) => agent.name);

    const add = (turn: ComposerTurn) => {
        onAdd(turn.text, agents.find((agent) => agent.name === assignee)?.id ?? null);
        setAdding(false);
    };

    const leave = (event: KeyboardEvent<HTMLDivElement>) => {
        if(event.key === 'Escape') setAdding(false);
    };

    return (
        <section aria-label='Tasks' className='flex min-h-0 flex-col'>
            <button type='button' aria-expanded={!isFolded} onClick={() => onFold(!isFolded)} className='flex shrink-0 items-baseline gap-2 self-start text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground'>
                <span className='text-[15px] font-medium text-foreground'>Tasks</span>
                <span className='text-[13px] text-muted tabular-nums'>{done} of {counted}</span>
                <ChevronRight aria-hidden='true' className={`size-3.5 shrink-0 self-center text-muted transition-transform motion-reduce:transition-none ${isFolded ? '' : 'rotate-90'}`} />
            </button>
            {isFolded ? (
                current === undefined ? null : (
                    <div className='mt-2 flex items-start gap-2'>
                        <TaskIcon state='active' />
                        <span className='min-w-0 flex-1 break-words text-[13px] text-muted'>{current.title}</span>
                    </div>
                )
            ) : (
                <>
                    <TaskList tasks={tasks} agents={agents} freshIds={freshIds} onSelectAgent={onSelectAgent} />
                    <div className='mt-3 shrink-0' onKeyDown={leave}>
                        {isAdding ? (
                            <Composer placeholder='Add a task for the fleet…' isFocused choice={{ label: 'Give it to', value: assignee, options: [ORCHESTRATOR_DECIDES, ...people], onChange: setAssignee }} onSend={add} />
                        ) : (
                            <button type='button' onClick={() => setAdding(true)} className='flex h-7 items-center gap-2 text-[13px] text-muted transition-colors hover:text-foreground'>
                                <Plus className='size-4' aria-hidden='true' />
                                Add a task
                            </button>
                        )}
                    </div>
                </>
            )}
        </section>
    );
};

export default TasksPanel;
