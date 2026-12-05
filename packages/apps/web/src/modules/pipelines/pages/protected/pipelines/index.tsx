import Bar from '@/shared/components/Bar';
import Group from '@/shared/components/Group';
import PipelineRow from '@/modules/pipelines/components/PipelineRow';
import ViewTabs from '@/shared/components/ViewTabs';
import { StatusTone } from '@/shared/components/StatusText';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { PipelineStatus } from '@science/contracts/pipelines/domain';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { Plus, Workflow } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

type View = 'open' | 'all' | 'done';

interface StatusGroup{
    title: string;
    tone: StatusTone;
    statuses: PipelineStatus[];
}

const GROUPS: StatusGroup[] = [
    { title: 'Needs you', tone: 'wait', statuses: ['waiting', 'review'] },
    { title: 'Running', tone: 'live', statuses: ['running', 'paused'] },
    { title: 'Done', tone: 'done', statuses: ['done'] }
];

const VIEW_GROUPS: Record<View, string[]> = {
    open: ['Needs you', 'Running'],
    all: ['Needs you', 'Running', 'Done'],
    done: ['Done']
};

const PipelinesPage = () => {
    const [view, setView] = useState<View>('all');
    const pipelines = useQuery(pipelineRoutes.list).data ?? [];
    const groups = GROUPS.filter((group) => VIEW_GROUPS[view].includes(group.title));

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <Bar actions={(
                <Link to='/pipelines/new' className='flex h-7 items-center gap-1.5 rounded-md bg-foreground px-2.5 text-[12.5px] font-medium text-panel hover:opacity-90'>
                    <Plus className='size-[15px]' aria-hidden='true' />
                    New pipeline
                </Link>
            )}>
                <Workflow className='size-4 text-muted' aria-hidden='true' />
                <h1 className='text-[13px] font-medium'>Pipelines</h1>
                <span className='text-[12.5px] text-faint'>{pipelines.length}</span>
                <ViewTabs value={view} onChange={setView} className='ms-3 hidden sm:flex' options={[{ id: 'open', label: 'Open' }, { id: 'all', label: 'All' }, { id: 'done', label: 'Done' }]} />
            </Bar>
            <div className='min-h-0 flex-1 overflow-y-auto'>
                {groups.map((group) => {
                    const members = pipelines.filter((pipeline) => group.statuses.includes(pipeline.status));
                    if(members.length === 0) return null;

                    return (
                        <Group key={group.title} title={group.title} count={members.length} tone={group.tone}>
                            {members.map((pipeline) => <PipelineRow key={pipeline.id} pipeline={pipeline} />)}
                        </Group>
                    );
                })}
            </div>
        </div>
    );
};

export default PipelinesPage;
