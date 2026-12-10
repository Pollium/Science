import ClusterGauges from '@/modules/clusters/components/ClusterGauges';
import ClusterMenu, { MenuPoint } from '@/modules/clusters/components/ClusterMenu';
import WorkloadRow, { COLUMNS } from '@/modules/clusters/components/WorkloadRow';
import { useClusterActions } from '@/modules/clusters/hooks/use-cluster-actions';
import { gpuList } from '@/modules/clusters/utils/facts';
import Collapse from '@/shared/components/Collapse';
import ConfirmDialog from '@/shared/components/ConfirmDialog';
import RenameField from '@/shared/components/RenameField';
import { plural } from '@/shared/utils/format';
import { Cluster } from '@science/contracts/clusters/domain';
import { MouseEvent, useState } from 'react';

const ClusterRow = ({ cluster }: { cluster: Cluster }) => {
    const [isFolded, setFolded] = useState(false);
    const [isRenaming, setRenaming] = useState(false);
    const [isDeleting, setDeleting] = useState(false);
    const [menuAt, setMenuAt] = useState<MenuPoint | null>(null);
    const actions = useClusterActions(cluster.id);
    const pipelines = cluster.workloads.length;

    const toggle = (event: MouseEvent) => {
        if(isRenaming || event.detail > 1) return;
        setFolded(!isFolded);
    };

    const startRenaming = () => {
        setFolded((folded) => !folded);
        setRenaming(true);
    };

    const openMenu = (event: MouseEvent<HTMLDivElement>) => {
        event.preventDefault();
        const box = event.currentTarget.getBoundingClientRect();
        setMenuAt({ x: event.clientX - box.left, y: event.clientY - box.top });
    };

    const rename = (name: string) => {
        setRenaming(false);
        void actions.rename(name);
    };

    const remove = () => {
        setDeleting(false);
        void actions.remove();
    };

    return (
        <li className='relative border-b border-line last:border-b-0'>
            <div onClick={toggle} onContextMenu={openMenu} className={`grid h-14 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 px-4 transition-colors hover:bg-hover sm:px-6 ${pipelines === 0 ? '' : 'cursor-pointer'} ${COLUMNS}`}>
                <span className='flex min-w-0 items-baseline gap-2'>
                    {isRenaming ? (
                        <RenameField value={cluster.name} label='Machine name' className='-mx-1.5 h-7 min-w-[6ch] max-w-full shrink-0 px-1.5 text-[13.5px] [field-sizing:content]' onCommit={rename} onCancel={() => setRenaming(false)} />
                    ) : (
                        <button type='button' aria-expanded={pipelines === 0 ? undefined : !isFolded} onDoubleClick={startRenaming} className='max-w-full shrink-0 truncate rounded-sm text-left text-[13.5px] font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-foreground/30'>{cluster.name}</button>
                    )}
                    {isFolded && pipelines > 0 ? <span className='shrink-0 text-[12.5px] text-muted'>{plural(pipelines, 'pipeline', 'pipelines')}</span> : null}
                    <span className='hidden truncate text-[12.5px] text-faint lg:inline'>{cluster.osVersion} · {cluster.cores} cores · {cluster.gpus.length === 0 ? 'no GPU' : gpuList(cluster.gpus)}</span>
                </span>
                <ClusterGauges cluster={cluster} />
            </div>
            <ClusterMenu name={cluster.name} at={menuAt} onClose={() => setMenuAt(null)} onDelete={() => setDeleting(true)} />
            {pipelines === 0 ? null : (
                <Collapse isOpen={!isFolded}>
                    <ul className='pb-2'>
                        {cluster.workloads.map((workload) => <WorkloadRow key={workload.workspaceId} workload={workload} />)}
                    </ul>
                </Collapse>
            )}
            <ConfirmDialog
                isOpen={isDeleting}
                title={`Delete ${cluster.name}?`}
                description='The machine leaves the lab and its runner stops working for it. Connecting it again takes a new connect command.'
                confirmLabel='Delete machine'
                onCancel={() => setDeleting(false)}
                onConfirm={remove}
            />
        </li>
    );
};

export default ClusterRow;
