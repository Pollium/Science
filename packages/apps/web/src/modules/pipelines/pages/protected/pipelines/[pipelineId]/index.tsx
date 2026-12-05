import Bar from '@/shared/components/Bar';
import Empty from '@/shared/components/Empty';
import FleetView from '@/modules/pipelines/components/FleetView';
import LiteratureView from '@/modules/pipelines/components/LiteratureView';
import PipelineHeader from '@/modules/pipelines/components/PipelineHeader';
import ReviewTab from '@/modules/pipelines/components/ReviewTab';
import TerminalGrid from '@/modules/terminals/components/TerminalGrid';
import StatusText from '@/shared/components/StatusText';
import Tool from '@/shared/components/Tool';
import ViewTabs from '@/shared/components/ViewTabs';
import WorkspaceView from '@/modules/pipelines/components/WorkspaceView';
import { STATUS_LABEL, STATUS_TONE } from '@/modules/pipelines/utils/labels';
import { agentsOf, lanesOf } from '@/mock/agents';
import { draftOf } from '@/mock/drafts';
import { foundFor, papersOf, questionsOf } from '@/mock/literature';
import { liveMessages, messagesOf } from '@/mock/messages';
import { pipelineById } from '@/mock/pipelines';
import { commentsOf, reviewsOf } from '@/mock/reviews';
import { terminalsOf } from '@/mock/terminals';
import { taskEventsOf, tasksOf } from '@/mock/tasks';
import { useReplay } from '@/shared/hooks/use-replay';
import { backOf } from '@/shared/utils/back';
import { PipelineTab, sectionsOf, tabLink, tabOf } from '@/modules/pipelines/utils/tabs';
import { toast } from '@heroui/react';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { clusterRoutes } from '@science/contracts/clusters/routes';
import { workspaceRoutes } from '@science/contracts/workspaces/routes';
import { ChevronRight, ExternalLink, Pause } from 'lucide-react';
import { TaskEvent } from '@science/contracts/tasks/domain';
import { Suspense, lazy } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

const PaperEditor = lazy(() => import('@/modules/paper/components/PaperEditor'));

const LIVE_PIPELINE = 'ptm-thermal';
const LIVE_EVERY_MS = 6_000;
const NO_EVENTS: TaskEvent[] = [];

const PipelinePage = () => {
    const { pipelineId = '' } = useParams();
    const { search, state } = useLocation();
    const back = backOf(state);
    const navigate = useNavigate();
    const live = useReplay(pipelineId === LIVE_PIPELINE ? liveMessages : [], LIVE_EVERY_MS);
    const pipeline = pipelineById(pipelineId);
    const workspace = useQuery(workspaceRoutes.read, { path: { id: pipeline?.workspaceId } }).data;
    const cluster = useQuery(clusterRoutes.read, { path: { id: workspace?.clusterId } }).data;

    if(pipeline === undefined) return <Empty>This pipeline does not exist.</Empty>;

    const tab = tabOf(search);
    const agents = agentsOf(pipeline.id);
    const messages = [...messagesOf(pipeline.id), ...live];
    const draft = draftOf(pipeline.id);
    const reviews = reviewsOf(pipeline.id);
    const open = (next: PipelineTab) => void navigate(tabLink(pipeline.id, next), { state });
    const options = sectionsOf(pipeline).map((section) => ({ id: section.id, label: section.label, count: section.count === 0 ? undefined : String(section.count) }));

    return (
        <div className='flex min-h-0 flex-1 flex-col overflow-y-auto lg:overflow-hidden'>
            <Bar actions={(
                <>
                    {tab === 'workspace' && workspace !== null && cluster !== null ? (
                        <a href={workspace.editorUrl} target='_blank' rel='noreferrer' title={`${workspace.image} on ${cluster.name}, ${workspace.cpuLimit} cores and ${workspace.memoryGb} GB`} className='me-1 flex h-7 items-center gap-1.5 rounded-md px-2 text-[12.5px] text-muted transition-colors hover:bg-hover hover:text-foreground'>
                            <span className='hidden md:inline'>{cluster.name}</span>
                            <ExternalLink className='size-[15px]' aria-hidden='true' />
                        </a>
                    ) : null}
                    <span className='me-2 hidden text-[12px] sm:inline'><StatusText tone={STATUS_TONE[pipeline.status]}>{STATUS_LABEL[pipeline.status]}</StatusText></span>
                    <Tool icon={Pause} label='Pause' hint='Pause every agent and stop the containers' onPress={() => toast('Paused. The containers keep their files and resume where they stopped.')} />
                </>
            )}>
                <Link to={back?.to ?? '/pipelines'} className='text-[13px] text-muted hover:text-foreground'>{back?.label ?? 'Pipelines'}</Link>
                <ChevronRight className='size-3.5 shrink-0 text-faint' aria-hidden='true' />
                <h1 className='truncate text-[13px] font-medium'>{pipeline.title}</h1>
            </Bar>
            {tab === 'fleet' ? <PipelineHeader pipeline={pipeline} /> : null}
            <div className='flex h-10 shrink-0 items-center border-b border-line px-3 sm:px-4 lg:hidden'>
                <ViewTabs value={tab} options={options} onChange={open} />
            </div>
            {tab === 'fleet' ? <FleetView key={pipeline.id} agents={agents} lanes={lanesOf(pipeline.id)} messages={messages} reviews={reviews} tasks={tasksOf(pipeline.id)} taskEvents={pipeline.status === 'running' ? taskEventsOf(pipeline.id) : NO_EVENTS} freshCount={live.length === 0 ? 0 : 1} isLive={pipeline.status === 'running'} /> : null}
            {tab === 'workspace' && workspace !== null ? <WorkspaceView workspace={workspace} /> : null}
            {tab === 'terminals' ? <TerminalGrid key={`${pipeline.id}${search}`} terminals={terminalsOf(pipeline.id)} agents={agents} agentId={new URLSearchParams(search).get('agent')} /> : null}
            {tab === 'paper' && draft !== undefined ? <Suspense><PaperEditor key={pipeline.id} workspaceId={pipeline.workspaceId} comments={commentsOf(pipeline.id)} /></Suspense> : null}
            {tab === 'paper' && draft === undefined ? <Empty>The writer has not started. It begins once the first results are in.</Empty> : null}
            {tab === 'literature' ? <LiteratureView seeds={papersOf(pipeline.seedIds)} found={foundFor(pipeline.id)} questions={questionsOf(pipeline.id)} /> : null}
            {tab === 'review' ? <ReviewTab items={reviews} /> : null}
        </div>
    );
};

export default PipelinePage;
