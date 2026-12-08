import AutopilotTool from '@/modules/pipelines/components/AutopilotTool';
import Bar from '@/shared/components/Bar';
import ClusterSelect from '@/modules/pipelines/components/ClusterSelect';
import Empty from '@/shared/components/Empty';
import FleetView from '@/modules/pipelines/components/FleetView';
import LiteratureView from '@/modules/pipelines/components/LiteratureView';
import PauseTool from '@/modules/pipelines/components/PauseTool';
import PipelineHeader from '@/modules/pipelines/components/PipelineHeader';
import ReviewTab from '@/modules/pipelines/components/ReviewTab';
import PipelineTerminals from '@/modules/terminals/components/PipelineTerminals';
import StatusText from '@/shared/components/StatusText';
import ViewTabs from '@/shared/components/ViewTabs';
import WorkspaceView from '@/modules/pipelines/components/WorkspaceView';
import { STATUS_LABEL, STATUS_TONE } from '@/modules/pipelines/utils/labels';
import { usePipelineLive } from '@/modules/pipelines/hooks/use-pipeline-live';
import { usePipelineSections } from '@/modules/pipelines/hooks/use-pipeline-sections';
import { backOf } from '@/shared/utils/back';
import { PipelineTab, tabLink, tabOf } from '@/modules/pipelines/utils/tabs';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { agentRoutes } from '@science/contracts/agents/routes';
import { clusterRoutes } from '@science/contracts/clusters/routes';
import { literatureRoutes } from '@science/contracts/literature/routes';
import { paperRoutes } from '@science/contracts/papers/routes';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { reviewRoutes } from '@science/contracts/reviews/routes';
import { taskRoutes } from '@science/contracts/tasks/routes';
import { workspaceRoutes } from '@science/contracts/workspaces/routes';
import { ChevronRight, ExternalLink } from 'lucide-react';
import { Suspense, lazy } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

const PaperEditor = lazy(() => import('@/modules/paper/components/PaperEditor'));

const PipelinePage = () => {
    const { pipelineId = '' } = useParams();
    const { search, state } = useLocation();
    const back = backOf(state);
    const navigate = useNavigate();
    const target = { path: { id: pipelineId } };
    const pipeline = useQuery(pipelineRoutes.read, target);
    const agents = useQuery(agentRoutes.list, target);
    const messages = useQuery(agentRoutes.messages, target);
    const tasks = useQuery(taskRoutes.list, target);
    const reviews = useQuery(reviewRoutes.ofPipeline, target);
    const comments = useQuery(reviewRoutes.comments, target);
    const papers = useQuery(literatureRoutes.papers, target);
    const questions = useQuery(literatureRoutes.questions, target);
    const drafts = useQuery(paperRoutes.drafts, target);
    const workspace = useQuery(workspaceRoutes.read, { path: { id: pipeline.data?.workspaceId ?? undefined } }).data;
    const cluster = useQuery(clusterRoutes.read, { path: { id: workspace?.clusterId } }).data;
    const sections = usePipelineSections(pipelineId);
    usePipelineLive(pipelineId);

    if(pipeline.data === null) return pipeline.loading ? null : <Empty>This pipeline does not exist.</Empty>;

    const current = pipeline.data;
    const tab = tabOf(search);
    const draft = drafts.data?.at(-1);
    const seeds = papers.data?.filter((paper) => current.seedIds.includes(paper.id)) ?? [];
    const found = papers.data?.filter((paper) => !current.seedIds.includes(paper.id)) ?? [];
    const open = (next: PipelineTab) => void navigate(tabLink(current.id, next), { state });
    const options = sections.map((section) => ({ id: section.id, label: section.label, count: section.count === 0 ? undefined : String(section.count) }));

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
                    {current.status === 'paused' ? null : <span className='me-2 hidden text-[12px] sm:inline'><StatusText tone={STATUS_TONE[current.status]}>{STATUS_LABEL[current.status]}</StatusText></span>}
                    <div className='flex items-center gap-2'>
                        <span className='hidden md:block'><ClusterSelect pipeline={current} /></span>
                        <AutopilotTool pipeline={current} />
                        <PauseTool pipeline={current} />
                    </div>
                </>
            )}>
                <Link to={back?.to ?? '/pipelines'} className='text-[13px] text-muted hover:text-foreground'>{back?.label ?? 'Pipelines'}</Link>
                <ChevronRight className='size-3.5 shrink-0 text-faint' aria-hidden='true' />
                <h1 className='truncate text-[13px] font-medium'>{current.title}</h1>
            </Bar>
            {tab === 'fleet' ? <PipelineHeader pipeline={current} /> : null}
            <div className='flex h-10 shrink-0 items-center border-b border-line px-3 sm:px-4 lg:hidden'>
                <ViewTabs value={tab} options={options} onChange={open} />
            </div>
            {tab === 'fleet' && agents.data !== null && messages.data !== null && tasks.data !== null && reviews.data !== null ? <FleetView key={current.id} pipelineId={current.id} agents={agents.data} lanes={current.lanes} messages={messages.data} reviews={reviews.data} tasks={tasks.data} isLive={current.status === 'running'} /> : null}
            {tab === 'workspace' && workspace !== null ? <WorkspaceView workspace={workspace} /> : null}
            {tab === 'workspace' && workspace === null ? <Empty>The workspace has not started on its machine yet.</Empty> : null}
            {tab === 'terminals' ? <PipelineTerminals key={`${current.id}${search}`} pipelineId={current.id} agents={agents.data ?? []} agentId={new URLSearchParams(search).get('agent')} /> : null}
            {tab === 'paper' && draft !== undefined && comments.data !== null && workspace !== null ? <Suspense><PaperEditor key={`${current.id}:${workspace.id}`} pipelineId={current.id} workspaceId={workspace.id} comments={comments.data} /></Suspense> : null}
            {tab === 'paper' && drafts.data !== null && draft === undefined ? <Empty>The writer has not started. It begins once the first results are in.</Empty> : null}
            {tab === 'literature' && papers.data !== null && questions.data !== null ? <LiteratureView seeds={seeds} found={found} questions={questions.data} /> : null}
            {tab === 'review' && reviews.data !== null ? <ReviewTab items={reviews.data} /> : null}
        </div>
    );
};

export default PipelinePage;
