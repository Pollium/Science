import Bar from '@/shared/components/Bar';
import DiscussionView from '@/modules/pipelines/components/DiscussionView';
import Empty from '@/shared/components/Empty';
import FleetView from '@/modules/pipelines/components/FleetView';
import LiteratureView from '@/modules/pipelines/components/LiteratureView';
import PaperView from '@/modules/pipelines/components/PaperView';
import PipelineHeader from '@/modules/pipelines/components/PipelineHeader';
import ReviewTab from '@/modules/pipelines/components/ReviewTab';
import StatusDot from '@/shared/components/StatusDot';
import Tool from '@/shared/components/Tool';
import ViewTabs from '@/shared/components/ViewTabs';
import WaitingBanner from '@/modules/pipelines/components/WaitingBanner';
import WorkspaceView from '@/modules/pipelines/components/WorkspaceView';
import { STATUS_LABEL, STATUS_TONE } from '@/modules/pipelines/utils/labels';
import { agentsOf, lanesOf } from '@/mock/agents';
import { clusterById } from '@/mock/clusters';
import { draftOf } from '@/mock/drafts';
import { foundFor, papersOf, questionsOf } from '@/mock/literature';
import { liveMessages, messagesOf } from '@/mock/messages';
import { pipelineById } from '@/mock/pipelines';
import { commentsOf, reviewsOf } from '@/mock/reviews';
import { templateById } from '@/mock/templates';
import { workspaceById } from '@/mock/workspaces';
import { useReplay } from '@/shared/hooks/use-replay';
import { toast } from '@heroui/react';
import { ChevronRight, Pause } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';

type Tab = 'fleet' | 'workspace' | 'paper' | 'literature' | 'discussion' | 'review';

const TABS: Tab[] = ['fleet', 'workspace', 'paper', 'literature', 'discussion', 'review'];
const LIVE_PIPELINE = 'ptm-thermal';
const LIVE_EVERY_MS = 6_000;

const isTab = (value: string | null): value is Tab => TABS.some((tab) => tab === value);

const PipelinePage = () => {
    const { pipelineId = '' } = useParams();
    const [params, setParams] = useSearchParams();
    const live = useReplay(pipelineId === LIVE_PIPELINE ? liveMessages : [], LIVE_EVERY_MS);
    const pipeline = pipelineById(pipelineId);
    const workspace = workspaceById(pipeline?.workspaceId ?? '');
    const cluster = clusterById(pipeline?.clusterId ?? '');

    if(pipeline === undefined || workspace === undefined || cluster === undefined) return <Empty>This pipeline does not exist.</Empty>;

    const requested = params.get('tab');
    const tab: Tab = isTab(requested) ? requested : 'fleet';
    const agents = agentsOf(pipeline.id);
    const messages = [...messagesOf(pipeline.id), ...live];
    const draft = draftOf(pipeline.id);
    const reviews = reviewsOf(pipeline.id);
    const waiting = reviews.find((item) => item.state === 'waiting');
    const templateName = templateById(pipeline.templateId)?.name ?? pipeline.templateId;
    const open = (next: Tab) => setParams(next === 'fleet' ? {} : { tab: next });

    const options = [
        { id: 'fleet' as const, label: 'Fleet', count: String(agents.length) },
        { id: 'workspace' as const, label: 'Workspace' },
        { id: 'paper' as const, label: 'Paper' },
        { id: 'literature' as const, label: 'Literature', count: String(pipeline.seedIds.length + foundFor(pipeline.id).length) },
        { id: 'discussion' as const, label: 'Discussion', count: String(messages.length) },
        { id: 'review' as const, label: 'Review', count: String(reviews.filter((item) => item.state === 'waiting').length) }
    ];

    return (
        <div className='flex min-h-0 flex-1 flex-col overflow-y-auto lg:overflow-hidden'>
            <Bar actions={(
                <>
                    <span className='me-2 hidden items-center gap-1.5 text-[12px] text-muted sm:flex'>
                        <StatusDot tone={STATUS_TONE[pipeline.status]} isPulsing={pipeline.status === 'running'} />
                        {STATUS_LABEL[pipeline.status]}
                    </span>
                    <Tool icon={Pause} label='Pause' hint='Pause every agent and stop the containers' onPress={() => toast('Paused. The containers keep their files and resume where they stopped.')} />
                </>
            )}>
                <span className='size-2.5 shrink-0 rounded-[3px]' style={{ backgroundColor: pipeline.color }} aria-hidden='true' />
                <Link to='/pipelines' className='text-[13px] text-muted hover:text-foreground'>Pipelines</Link>
                <ChevronRight className='size-3.5 shrink-0 text-faint' aria-hidden='true' />
                <h1 className='truncate text-[13px] font-medium'>{pipeline.title}</h1>
            </Bar>
            {waiting === undefined || tab === 'review' ? null : <WaitingBanner title={waiting.title} onOpen={() => open('review')} />}
            {tab === 'fleet' || tab === 'literature' ? <PipelineHeader pipeline={pipeline} templateName={templateName} clusterName={cluster.name} /> : null}
            <div className='flex h-10 shrink-0 items-center border-b border-line px-3 sm:px-4'>
                <ViewTabs value={tab} options={options} onChange={open} />
            </div>
            {tab === 'fleet' ? <FleetView agents={agents} lanes={lanesOf(pipeline.id)} messages={messages} freshCount={live.length === 0 ? 0 : 1} isLive={pipeline.status === 'running'} /> : null}
            {tab === 'workspace' ? <WorkspaceView workspace={workspace} cluster={cluster} /> : null}
            {tab === 'paper' && draft !== undefined ? <PaperView draft={draft} comments={commentsOf(pipeline.id)} templateName={templateName} /> : null}
            {tab === 'paper' && draft === undefined ? <Empty>The writer has not started. It begins once the first results are in.</Empty> : null}
            {tab === 'literature' ? <LiteratureView seeds={papersOf(pipeline.seedIds)} found={foundFor(pipeline.id)} questions={questionsOf(pipeline.id)} /> : null}
            {tab === 'discussion' ? <DiscussionView agents={agents} messages={messages} /> : null}
            {tab === 'review' ? <ReviewTab items={reviews} /> : null}
        </div>
    );
};

export default PipelinePage;
