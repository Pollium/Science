import AgentGraph, { Dock } from '@/modules/pipelines/components/AgentGraph';
import AgentPeek from '@/modules/pipelines/components/AgentPeek';
import MessageThread from '@/modules/pipelines/components/MessageThread';
import TasksPanel from '@/modules/pipelines/components/TasksPanel';
import { applyTasks } from '@/modules/pipelines/utils/tasks';
import DecisionCard from '@/modules/review/components/DecisionCard';
import { useVerdicts } from '@/modules/review/hooks/use-verdicts';
import Composer from '@/shared/components/Composer';
import StatusText, { StatusTone } from '@/shared/components/StatusText';
import { useReplay } from '@/shared/hooks/use-replay';
import { ScrollShadow, toast } from '@heroui/react';
import { Agent, AgentMessage, AgentStatus } from '@science/contracts/agents/domain';
import { ReviewItem, ReviewKind, ReviewState } from '@science/contracts/reviews/domain';
import { PipelineTask, TaskEvent } from '@science/contracts/tasks/domain';
import { ChevronDown } from 'lucide-react';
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

interface Tally{
    label: string;
    tone: StatusTone;
    statuses: AgentStatus[];
}

const FEED = 30;
const TASK_EVERY_MS = 9_000;
const SIDE_ROOM = 392;
const WIDE = '(min-width: 64rem)';
const ROOMY = '(min-width: 112rem)';
const CARD = 'rounded-2xl bg-raised shadow-[0_0_0_1px_var(--line),0_24px_48px_-20px_rgba(0,0,0,0.35)]';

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
    if(state === 'delegated') return { ...agent, status: 'working', task: 'Deciding on its own, and will tell you what it chose' };

    return { ...agent, status: 'working', task: AFTER[item.kind] };
};

const FleetView = ({ agents, lanes, messages, reviews, tasks, taskEvents, freshCount, isLive }: FleetViewProps) => {
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [isTalkOpen, setTalkOpen] = useState(() => window.matchMedia(ROOMY).matches);
    const [isCardFolded, setCardFolded] = useState(() => !window.matchMedia(WIDE).matches);
    const [isTasksFolded, setTasksFolded] = useState(() => !window.matchMedia(WIDE).matches);
    const [mine, setMine] = useState<PipelineTask[]>([]);
    const verdicts = useVerdicts(reviews);
    const liveTasks = useReplay(taskEvents, TASK_EVERY_MS);
    const thread = useRef<HTMLDivElement>(null);
    const shown = agents.map((agent) => {
        const item = reviews.find((entry) => entry.agentId === agent.id && entry.state === 'waiting');

        return item === undefined ? agent : afterDecision(agent, item, verdicts.get(item.id) ?? 'waiting');
    });
    const selected = shown.find((agent) => agent.id === selectedId);
    const waiting = shown.find((agent) => agent.status === 'waiting');
    const review = waiting === undefined ? undefined : reviews.find((item) => item.agentId === waiting.id && verdicts.get(item.id) === 'waiting');
    const orchestrator = shown.find((agent) => agent.role === 'orchestrator');
    const feed = messages.slice(-FEED);
    const allTasks = [...applyTasks(tasks, liveTasks), ...mine];
    const freshIds = [...liveTasks.flatMap((event) => event.kind === 'add' ? [event.task.id] : []), ...mine.map((task) => task.id)];
    const lead = agents.find((agent) => agent.role === 'lead');
    const [recipient, setRecipient] = useState(lead?.name ?? 'Lead');
    const people = agents.filter((agent) => agent.status !== 'planned' && agent.role !== 'orchestrator').map((agent) => agent.name);

    useEffect(() => {
        const element = thread.current;
        if(element !== null) element.scrollTop = element.scrollHeight;
    }, [feed.length, isTalkOpen]);

    const addTask = (title: string, ownerId: string | null) => {
        const owner = agents.find((agent) => agent.id === ownerId);
        setMine([...mine, { id: `mine-${mine.length + 1}`, pipelineId: agents[0]?.pipelineId ?? '', title, state: 'pending', ownerId, addedById: 'researcher', addedAt: new Date().toISOString(), note: '' }]);
        toast(owner === undefined ? 'Added. The orchestrator will give it to an agent.' : `Added for ${owner.name}.`);
    };

    const topDock = (): Dock[] => {
        if(selected !== undefined) return [{ key: 'agent', agentId: selected.id, tone: 'line', isRoomy: true, isGrowing: false, content: <AgentPeek agent={selected} agents={shown} messages={messages} onClose={() => setSelectedId(null)} /> }];
        if(review === undefined || waiting === undefined) return [];

        return [{ key: 'decision', agentId: waiting.id, tone: 'wait', isRoomy: !isCardFolded, isGrowing: false, content: <DecisionCard item={review} agentName={waiting.name} isFolded={isCardFolded} onFold={setCardFolded} /> }];
    };

    const taskDock: Dock[] = orchestrator === undefined || allTasks.length === 0 ? [] : [{
        key: 'tasks',
        agentId: orchestrator.id,
        tone: 'line',
        isRoomy: !isTasksFolded,
        isGrowing: !isTasksFolded,
        content: <TasksPanel tasks={allTasks} agents={shown} freshIds={freshIds} isFolded={isTasksFolded} onFold={setTasksFolded} onSelectAgent={setSelectedId} onAdd={addTask} />
    }];

    return (
        <div className='relative h-[36rem] shrink-0 bg-[radial-gradient(120%_90%_at_50%_0%,var(--panel)_0%,var(--band)_75%)] lg:h-auto lg:min-h-0 lg:flex-1'>
            <AgentGraph agents={shown} lanes={lanes} messages={messages} selectedId={selectedId} docks={[...topDock(), ...taskDock]} rightRoom={isTalkOpen ? SIDE_ROOM : 0} onSelect={setSelectedId} />
            <p className='pointer-events-none absolute left-1/2 top-4 hidden -translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-full bg-raised/85 px-3.5 py-1.5 text-[12px] shadow-[0_0_0_1px_var(--line)] backdrop-blur md:flex'>
                {TALLY.map((entry) => {
                    const total = shown.filter((agent) => entry.statuses.includes(agent.status)).length;

                    return total === 0 ? null : <span key={entry.label}><StatusText tone={entry.tone}>{total} {entry.label}</StatusText></span>;
                })}
            </p>
            {isTalkOpen ? (
                <section aria-label='Messages' className={`absolute bottom-4 right-4 top-4 flex w-[23rem] max-w-[calc(100%-2rem)] flex-col overflow-hidden ${CARD}`}>
                    <header className='flex h-12 shrink-0 items-center gap-2 ps-4 pe-2'>
                        <span className='text-[14px] font-semibold tracking-[-0.01em]'>Messages</span>
                        <span className='text-[12.5px] text-muted tabular-nums'>{messages.length}</span>
                        {isLive ? <span className='text-[12px] text-live'>Live</span> : null}
                        <button type='button' onClick={() => setTalkOpen(false)} aria-label='Fold' title='Fold' className='ms-auto grid size-7 place-items-center rounded-md text-muted transition-colors hover:bg-hover hover:text-foreground'>
                            <ChevronDown className='size-4 rotate-180' aria-hidden='true' />
                        </button>
                    </header>
                    <ScrollShadow ref={thread} hideScrollBar size={28} className='min-h-0 flex-1'>
                        <MessageThread messages={feed} agents={agents} freshCount={freshCount} />
                    </ScrollShadow>
                    <div className='shrink-0 p-2.5'>
                        <Composer placeholder='Message the fleet…' choice={{ label: 'Send to', value: recipient, options: people, onChange: setRecipient }} onSend={() => toast(`Sent to ${recipient}.`)} />
                    </div>
                </section>
            ) : (
                <button type='button' onClick={() => setTalkOpen(true)} className={`absolute right-4 top-4 flex h-8 items-center gap-2 rounded-full ps-3 pe-2.5 text-[12.5px] transition-colors hover:bg-band ${CARD}`}>
                    <span className='font-medium text-foreground'>Messages</span>
                    <span className='text-muted tabular-nums'>{messages.length}</span>
                    {isLive ? <span className='size-1.5 rounded-full bg-live animate-pulse-dot' aria-hidden='true' /> : null}
                    <ChevronDown className='size-3.5 text-muted' aria-hidden='true' />
                </button>
            )}
        </div>
    );
};

export default FleetView;
