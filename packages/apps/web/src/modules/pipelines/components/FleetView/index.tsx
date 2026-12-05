import AgentGraph, { Dock } from '@/modules/pipelines/components/AgentGraph';
import AgentPeek from '@/modules/pipelines/components/AgentPeek';
import MessageThread from '@/modules/pipelines/components/MessageThread';
import TaskList from '@/modules/pipelines/components/TaskList';
import { applyTasks } from '@/modules/pipelines/utils/tasks';
import DecisionCard from '@/modules/review/components/DecisionCard';
import { useVerdicts } from '@/modules/review/hooks/use-verdicts';
import Composer from '@/shared/components/Composer';
import StatusText, { StatusTone } from '@/shared/components/StatusText';
import ViewTabs from '@/shared/components/ViewTabs';
import { useReplay } from '@/shared/hooks/use-replay';
import { Agent, AgentMessage, AgentStatus } from '@science/contracts/agents/domain';
import { ReviewItem, ReviewKind, ReviewState } from '@science/contracts/reviews/domain';
import { PipelineTask, TaskEvent } from '@science/contracts/tasks/domain';
import { toast } from '@heroui/react';
import { ChevronDown, ListChecks } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface FleetViewProps{
    agents: Agent[];
    lanes: string[];
    messages: AgentMessage[];
    reviews: ReviewItem[];
    tasks: PipelineTask[];
    taskEvents: TaskEvent[];
    freshCount: number;
    isLive: boolean;
}

type Side = 'tasks' | 'messages';

interface Tally{
    label: string;
    tone: StatusTone;
    statuses: AgentStatus[];
}

const FEED = 30;
const TASK_EVERY_MS = 9_000;
const SIDE_ROOM = 392;
const WIDE = '(min-width: 64rem)';
const ROOMY = '(min-width: 96rem)';
const LEAD_DECIDES = 'Lead decides';

const TALLY: Tally[] = [
    { label: 'working', tone: 'live', statuses: ['working'] },
    { label: 'waiting for you', tone: 'wait', statuses: ['waiting'] },
    { label: 'objecting', tone: 'stop', statuses: ['blocked'] },
    { label: 'done', tone: 'idle', statuses: ['done', 'idle'] },
    { label: 'planned', tone: 'done', statuses: ['planned'] }
];

const AFTER: Record<ReviewKind, string> = {
    question: 'Starting the experiments you approved',
    paper: 'Exporting the paper you approved',
    figure: 'Placing the figure you approved in the paper',
    claim: 'Carrying on with the claim you approved'
};

const afterDecision = (agent: Agent, item: ReviewItem, state: ReviewState): Agent => {
    if(state === 'waiting') return agent;
    if(state === 'rejected') return { ...agent, status: 'idle', task: 'Recording why you rejected it' };
    if(state === 'changes') return { ...agent, status: 'working', task: 'Working on the changes you asked for' };

    return { ...agent, status: 'working', task: AFTER[item.kind] };
};

const FleetView = ({ agents, lanes, messages, reviews, tasks, taskEvents, freshCount, isLive }: FleetViewProps) => {
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [side, setSide] = useState<Side>('tasks');
    const [isSideOpen, setSideOpen] = useState(() => window.matchMedia(ROOMY).matches);
    const [isCardFolded, setCardFolded] = useState(() => !window.matchMedia(WIDE).matches);
    const [mine, setMine] = useState<PipelineTask[]>([]);
    const verdicts = useVerdicts(reviews);
    const liveTasks = useReplay(taskEvents, TASK_EVERY_MS);
    const list = useRef<HTMLOListElement>(null);
    const shown = agents.map((agent) => {
        const item = reviews.find((entry) => entry.agentId === agent.id && entry.state === 'waiting');

        return item === undefined ? agent : afterDecision(agent, item, verdicts.get(item.id) ?? 'waiting');
    });
    const selected = shown.find((agent) => agent.id === selectedId);
    const waiting = shown.find((agent) => agent.status === 'waiting');
    const review = waiting === undefined ? undefined : reviews.find((item) => item.agentId === waiting.id && verdicts.get(item.id) === 'waiting');
    const feed = messages.slice(-FEED);
    const allTasks = [...applyTasks(tasks, liveTasks), ...mine];
    const freshIds = [...liveTasks.flatMap((event) => event.kind === 'add' ? [event.task.id] : []), ...mine.map((task) => task.id)];
    const active = allTasks.filter((task) => task.state === 'active').length;
    const lead = agents.find((agent) => agent.role === 'lead');
    const [recipient, setRecipient] = useState(lead?.name ?? 'Lead');
    const [assignee, setAssignee] = useState(LEAD_DECIDES);
    const people = agents.filter((agent) => agent.status !== 'planned').map((agent) => agent.name);

    useEffect(() => {
        const element = list.current;
        if(element !== null && side === 'messages') element.scrollTop = element.scrollHeight;
    }, [feed.length, side, isSideOpen]);

    const addTask = (title: string) => {
        const owner = agents.find((agent) => agent.name === assignee);
        setMine([...mine, { id: `mine-${mine.length + 1}`, pipelineId: agents[0]?.pipelineId ?? '', title, state: 'pending', ownerId: owner?.id ?? null, addedById: 'researcher', addedAt: new Date().toISOString(), note: '' }]);
        toast(owner === undefined ? 'Added. The lead will give it to an agent.' : `Added for ${owner.name}.`);
    };

    const dockOf = (): Dock | null => {
        if(selected !== undefined) return { agentId: selected.id, tone: 'line', isRoomy: true, content: <AgentPeek agent={selected} agents={shown} messages={messages} onClose={() => setSelectedId(null)} /> };
        if(review === undefined || waiting === undefined) return null;

        return { agentId: waiting.id, tone: 'wait', isRoomy: !isCardFolded, content: <DecisionCard item={review} agentName={waiting.name} isFolded={isCardFolded} onFold={setCardFolded} /> };
    };

    return (
        <div className='relative h-[34rem] shrink-0 bg-[radial-gradient(120%_90%_at_50%_0%,var(--panel)_0%,var(--band)_75%)] lg:h-auto lg:min-h-0 lg:flex-1'>
            <AgentGraph agents={shown} lanes={lanes} messages={messages} selectedId={selectedId} dock={dockOf()} rightRoom={isSideOpen ? SIDE_ROOM : 0} onSelect={setSelectedId} />
            <p className='pointer-events-none absolute bottom-3 left-1/2 hidden -translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-full border border-line bg-panel/85 px-3.5 py-1.5 text-[12px] backdrop-blur sm:flex'>
                {TALLY.map((entry) => {
                    const total = shown.filter((agent) => entry.statuses.includes(agent.status)).length;

                    return total === 0 ? null : <span key={entry.label}><StatusText tone={entry.tone}>{total} {entry.label}</StatusText></span>;
                })}
                <span className='text-faint'>{messages.length} messages</span>
            </p>
            {isSideOpen ? (
                <section aria-label='Tasks and messages' className='absolute bottom-4 right-4 top-4 flex w-[23rem] max-w-[calc(100%-2rem)] flex-col overflow-hidden rounded-2xl bg-raised shadow-[0_0_0_1px_var(--line),0_24px_48px_-20px_rgba(0,0,0,0.35)]'>
                    <header className='flex h-12 shrink-0 items-center gap-2 border-b border-line ps-3 pe-2'>
                        <ViewTabs value={side} onChange={setSide} options={[{ id: 'tasks', label: 'Tasks', count: String(active) }, { id: 'messages', label: 'Messages', count: String(messages.length) }]} />
                        {isLive ? <span className='text-[12px] text-live'>Live</span> : null}
                        <button type='button' onClick={() => setSideOpen(false)} aria-label='Fold' title='Fold' className='ms-auto grid size-7 place-items-center rounded-md text-muted transition-colors hover:bg-hover hover:text-foreground'>
                            <ChevronDown className='size-4 rotate-180' aria-hidden='true' />
                        </button>
                    </header>
                    {side === 'tasks' ? (
                        <TaskList tasks={allTasks} agents={agents} freshIds={freshIds} onSelectAgent={setSelectedId} />
                    ) : (
                        <MessageThread ref={list} messages={feed} agents={agents} freshCount={freshCount} className='min-h-0 flex-1 overflow-y-auto' />
                    )}
                    <div className='shrink-0 border-t border-line p-2.5'>
                        {side === 'tasks' ? (
                            <Composer key='task' placeholder='Add a task for the fleet…' choice={{ label: 'Give it to', value: assignee, options: [LEAD_DECIDES, ...people], onChange: setAssignee }} onSend={(turn) => addTask(turn.text)} />
                        ) : (
                            <Composer key='message' placeholder='Message the fleet…' choice={{ label: 'Send to', value: recipient, options: people, onChange: setRecipient }} onSend={() => toast(`Sent to ${recipient}.`)} />
                        )}
                    </div>
                </section>
            ) : (
                <button type='button' onClick={() => setSideOpen(true)} className='absolute right-4 top-4 flex h-8 items-center gap-2 rounded-full bg-raised ps-3 pe-2.5 text-[12.5px] shadow-[0_0_0_1px_var(--line),0_10px_24px_-12px_rgba(0,0,0,0.3)] transition-colors hover:bg-band'>
                    <ListChecks className='size-4 text-muted' aria-hidden='true' />
                    <span className='font-medium text-foreground'>Tasks</span>
                    <span className='text-muted tabular-nums'>{active} running</span>
                    <ChevronDown className='size-3.5 text-muted' aria-hidden='true' />
                </button>
            )}
        </div>
    );
};

export default FleetView;
