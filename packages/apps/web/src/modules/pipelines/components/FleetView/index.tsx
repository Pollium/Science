import AgentGraph, { Dock } from '@/modules/pipelines/components/AgentGraph';
import AgentPeek from '@/modules/pipelines/components/AgentPeek';
import MessageThread from '@/modules/pipelines/components/MessageThread';
import TasksPanel from '@/modules/pipelines/components/TasksPanel';
import { useSendMessage } from '@/modules/pipelines/hooks/use-send-message';
import { toastFailure } from '@/modules/pipelines/utils/copy';
import { MESSAGE_FILTERS, MessageFilter, filterMessages, unansweredOf } from '@/modules/pipelines/utils/messages';
import DecisionCard from '@/modules/review/components/DecisionCard';
import Composer from '@/shared/components/Composer';
import StatusText, { StatusTone } from '@/shared/components/StatusText';
import ViewTabs from '@/shared/components/ViewTabs';
import { ScrollShadow, toast } from '@heroui/react';
import { useMutation } from '@pollium/readable-react/query/useMutation';
import { Agent, AgentMessage, AgentStatus } from '@science/contracts/agents/domain';
import { ReviewItem } from '@science/contracts/reviews/domain';
import { PipelineTask } from '@science/contracts/tasks/domain';
import { taskRoutes } from '@science/contracts/tasks/routes';
import { ChevronDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface FleetViewProps{
    pipelineId: string;
    agents: Agent[];
    lanes: string[];
    messages: AgentMessage[];
    reviews: ReviewItem[];
    tasks: PipelineTask[];
    isLive: boolean;
}

interface Tally{
    label: string;
    tone: StatusTone;
    statuses: AgentStatus[];
}

const FEED = 30;
const WIDE = '(min-width: 64rem)';
const ROOMY = '(min-width: 112rem)';
const CARD = 'glass rounded-2xl shadow-[0_0_0_1px_var(--line),0_24px_48px_-20px_rgba(0,0,0,0.35)]';

const TALLY: Tally[] = [
    { label: 'working', tone: 'live', statuses: ['working'] },
    { label: 'waiting for you', tone: 'wait', statuses: ['waiting'] },
    { label: 'objecting', tone: 'stop', statuses: ['blocked'] },
    { label: 'done', tone: 'idle', statuses: ['done', 'idle'] },
    { label: 'planned', tone: 'done', statuses: ['planned'] }
];

const FleetView = ({ pipelineId, agents, lanes, messages, reviews, tasks, isLive }: FleetViewProps) => {
    const [openedAt] = useState(() => Date.now());
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [isTalkOpen, setTalkOpen] = useState(() => window.matchMedia(ROOMY).matches);
    const [isCardFolded, setCardFolded] = useState(() => !window.matchMedia(WIDE).matches);
    const [isTasksFolded, setTasksFolded] = useState(() => !window.matchMedia(WIDE).matches);
    const [filter, setFilter] = useState<MessageFilter>('all');
    const addTask = useMutation(taskRoutes.add, { path: { id: pipelineId } });
    const send = useSendMessage(pipelineId);
    const thread = useRef<HTMLDivElement>(null);
    const isFresh = (at: string): boolean => Date.parse(at) > openedAt;
    const selected = agents.find((agent) => agent.id === selectedId);
    const waiting = agents.find((agent) => agent.status === 'waiting');
    const review = waiting === undefined ? undefined : reviews.find((item) => item.agentId === waiting.id && item.state === 'waiting');
    const feed = filterMessages(messages, filter).slice(-FEED);
    const openCount = unansweredOf(messages).size;
    const emptyCopy = MESSAGE_FILTERS.find((choice) => choice.id === filter)?.empty ?? '';
    const freshIds = tasks.filter((task) => isFresh(task.addedAt)).map((task) => task.id);
    const freshCount = filter === 'all' && messages.some((message) => isFresh(message.at)) ? 1 : 0;
    const lead = agents.find((agent) => agent.role === 'lead');
    const [recipient, setRecipient] = useState(lead?.name ?? 'Lead');
    const people = agents.filter((agent) => agent.status !== 'planned' && agent.role !== 'orchestrator').map((agent) => agent.name);

    useEffect(() => {
        const element = thread.current;
        if(element !== null) element.scrollTop = element.scrollHeight;
    }, [feed.length, filter, isTalkOpen]);

    const add = async (title: string, ownerId: string | null) => {
        try{
            await addTask.run({ body: { title, ownerId } });
            const owner = agents.find((agent) => agent.id === ownerId);
            toast(owner === undefined ? 'Added. The orchestrator will give it to an agent.' : `Added for ${owner.name}.`);
        }catch(cause: unknown){
            toastFailure(cause);
        }
    };

    const sendToRecipient = (text: string) => {
        const to = agents.find((agent) => agent.name === recipient);
        if(to !== undefined) send(to, text);
    };

    const topDock = (): Dock[] => {
        if(selected !== undefined) return [{ key: 'agent', agentId: selected.id, tone: 'line', isRoomy: true, content: <AgentPeek agent={selected} agents={agents} messages={messages} onClose={() => setSelectedId(null)} /> }];
        if(review === undefined || waiting === undefined) return [];

        return [{ key: 'decision', agentId: waiting.id, tone: 'wait', isRoomy: !isCardFolded, content: <DecisionCard item={review} agentName={waiting.name} isFolded={isCardFolded} onFold={setCardFolded} /> }];
    };

    const aside = tasks.length === 0 ? null : <TasksPanel tasks={tasks} agents={agents} freshIds={freshIds} isFolded={isTasksFolded} onFold={setTasksFolded} onSelectAgent={setSelectedId} onAdd={(title, ownerId) => void add(title, ownerId)} />;

    return (
        <div className='flex shrink-0 flex-col lg:min-h-0 lg:flex-1 lg:flex-row'>
            <div className='relative h-[36rem] min-w-0 bg-[radial-gradient(120%_90%_at_50%_0%,var(--panel)_0%,var(--band)_75%)] lg:h-auto lg:flex-1'>
                <AgentGraph agents={agents} lanes={lanes} messages={messages} selectedId={selectedId} aside={aside} isAsideRoomy={aside !== null && !isTasksFolded} docks={topDock()} onSelect={setSelectedId} />
                <p className='pointer-events-none absolute left-1/2 top-4 hidden -translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-full glass px-3.5 py-1.5 text-[12px] shadow-[0_0_0_1px_var(--line)] md:flex'>
                    {TALLY.map((entry) => {
                        const total = agents.filter((agent) => entry.statuses.includes(agent.status)).length;

                        return total === 0 ? null : <span key={entry.label}><StatusText tone={entry.tone}>{total} {entry.label}</StatusText></span>;
                    })}
                </p>
                {isTalkOpen ? null : (
                    <button type='button' onClick={() => setTalkOpen(true)} className={`absolute right-4 top-4 flex h-8 items-center gap-2 rounded-full ps-3 pe-2.5 text-[12.5px] transition-colors hover:bg-raised ${CARD}`}>
                        <span className='font-medium text-foreground'>Messages</span>
                        <span className='text-muted tabular-nums'>{messages.length}</span>
                        {isLive ? <span className='size-1.5 rounded-full bg-live animate-pulse-dot' aria-hidden='true' /> : null}
                        <ChevronDown className='size-3.5 text-muted' aria-hidden='true' />
                    </button>
                )}
            </div>
            {isTalkOpen ? (
                <section aria-label='Messages' className='flex h-[36rem] shrink-0 flex-col border-t border-line bg-panel lg:h-auto lg:w-[24.5rem] lg:border-l lg:border-t-0'>
                    <header className='flex h-13 shrink-0 items-center gap-2 ps-4 pe-2'>
                        <span className='text-[14px] font-semibold tracking-[-0.01em]'>Messages</span>
                        <span className='text-[12.5px] text-muted tabular-nums'>{messages.length}</span>
                        {isLive ? <span className='text-[12px] text-live'>Live</span> : null}
                        <button type='button' onClick={() => setTalkOpen(false)} aria-label='Fold' title='Fold' className='ms-auto grid size-7 place-items-center rounded-md text-muted transition-colors hover:bg-hover hover:text-foreground'>
                            <ChevronDown className='size-4 -rotate-90' aria-hidden='true' />
                        </button>
                    </header>
                    <ViewTabs value={filter} onChange={setFilter} className='flex border-b border-line px-3 pb-2.5' options={MESSAGE_FILTERS.map((choice) => ({ id: choice.id, label: choice.label, count: choice.id === 'open' && openCount > 0 ? String(openCount) : undefined }))} />
                    <ScrollShadow ref={thread} hideScrollBar size={28} className='min-h-0 flex-1'>
                        {feed.length === 0 ? <p className='px-4 py-10 text-center text-[13px] text-muted'>{emptyCopy}</p> : <MessageThread messages={feed} agents={agents} freshCount={freshCount} />}
                    </ScrollShadow>
                    <div className='shrink-0 border-t border-line p-3'>
                        <Composer placeholder='Message the fleet…' choice={{ label: 'Send to', value: recipient, options: people, onChange: setRecipient }} onSend={(turn) => sendToRecipient(turn.text)} />
                    </div>
                </section>
            ) : null}
        </div>
    );
};

export default FleetView;
