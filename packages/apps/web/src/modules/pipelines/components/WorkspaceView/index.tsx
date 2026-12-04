import Row from '@/shared/components/Row';
import Tool from '@/shared/components/Tool';
import { Cluster } from '@science/contracts/clusters/domain';
import { Workspace } from '@science/contracts/workspaces/domain';
import { ExternalLink, PanelRightClose, PanelRightOpen, Package } from 'lucide-react';
import { useState } from 'react';

interface WorkspaceViewProps{
    workspace: Workspace;
    cluster: Cluster;
}

const WorkspaceView = ({ workspace, cluster }: WorkspaceViewProps) => {
    const [isPanelOpen, setPanelOpen] = useState(true);

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <div className='flex h-10 shrink-0 items-center gap-2 border-b border-line px-3 text-[12px] text-muted'>
                <span className='truncate font-mono text-[11.5px]'>{cluster.host}:{workspace.path}</span>
                <span className='hidden truncate text-faint sm:inline'>· {workspace.image}</span>
                <span className='ms-auto flex items-center gap-0.5'>
                    <a href={workspace.editorUrl} target='_blank' rel='noreferrer' className='flex h-7 items-center gap-1.5 rounded-md px-2 text-[12.5px] text-muted transition-colors hover:bg-hover hover:text-foreground'>
                        <ExternalLink className='size-[15px]' aria-hidden='true' />
                        <span className='hidden md:inline'>Open in a tab</span>
                    </a>
                    <Tool icon={isPanelOpen ? PanelRightClose : PanelRightOpen} hint={isPanelOpen ? 'Hide environment' : 'Show environment'} onPress={() => setPanelOpen(!isPanelOpen)} />
                </span>
            </div>
            <div className='flex min-h-0 flex-1'>
                <iframe title={`Workspace of ${workspace.pipelineId}`} src={workspace.editorUrl} className='min-h-[30rem] min-w-0 flex-1 border-0 bg-[#1f1f1f]' allow='clipboard-read; clipboard-write' />
                {isPanelOpen ? (
                    <aside aria-label='Environment' className='hidden w-[19rem] shrink-0 flex-col gap-6 overflow-y-auto border-s border-line px-4 py-4 lg:flex'>
                        <div className='flex flex-col gap-1'>
                            <h3 className='text-[13px] font-medium'>Container</h3>
                            <p className='text-[12.5px] leading-[1.5] text-muted'>Ubuntu with full root inside. The agents install what the plan needs and pin every version so the work can be rebuilt.</p>
                        </div>
                        <div className='flex flex-col gap-0.5'>
                            <Row label='Runs on'>{cluster.name}</Row>
                            <Row label='Limits'>{workspace.cpuLimit} cores · {workspace.memoryGb} GB</Row>
                            <Row label='Runtime'>{cluster.runtime}</Row>
                        </div>
                        <div className='flex flex-col gap-2'>
                            <h3 className='text-[13px] font-medium'>Installed by the agents</h3>
                            {workspace.tools.length === 0 ? <p className='text-[12.5px] text-muted'>Nothing yet. The environment agent installs tools once the plan is fixed.</p> : (
                                <ul className='flex flex-col gap-3'>
                                    {workspace.tools.map((tool) => (
                                        <li key={tool.name} className='flex gap-2.5'>
                                            <Package className='mt-0.5 size-3.5 shrink-0 text-muted' aria-hidden='true' />
                                            <span className='flex min-w-0 flex-col gap-0.5'>
                                                <span className='text-[12.5px] text-foreground'>{tool.name} <span className='font-mono text-[11px] text-faint'>{tool.version}</span></span>
                                                <span className='text-[12px] leading-[1.45] text-muted'>{tool.reason}</span>
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </aside>
                ) : null}
            </div>
        </div>
    );
};

export default WorkspaceView;
