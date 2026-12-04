import Meter from '@/shared/components/Meter';
import StatusDot from '@/shared/components/StatusDot';
import { OS_LABEL } from '@/modules/clusters/utils/connect';
import { relative } from '@/shared/utils/format';
import { Cluster, ClusterStatus } from '@science/contracts/clusters/domain';
import { DotTone } from '@/shared/components/StatusDot';
import { Laptop, LucideIcon, Monitor, Server } from 'lucide-react';

const TONE: Record<ClusterStatus, DotTone> = { online: 'live', busy: 'wait', offline: 'idle' };
const STATE: Record<ClusterStatus, string> = { online: 'Online', busy: 'Busy', offline: 'Offline' };
const OS_ICON: Record<Cluster['os'], LucideIcon> = { linux: Server, macos: Laptop, windows: Monitor };

const ClusterRow = ({ cluster }: { cluster: Cluster }) => {
    const Icon = OS_ICON[cluster.os];
    const gpus = cluster.gpus.map((gpu) => `${gpu.count}× ${gpu.model} ${gpu.memoryGb} GB`).join(', ');

    return (
        <li className='grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b border-line px-4 py-3.5 last:border-b-0 md:grid-cols-[auto_minmax(0,1.4fr)_minmax(0,1fr)_8rem_7rem]'>
            <span className='grid size-8 place-items-center rounded-md border border-line text-muted'><Icon className='size-4' aria-hidden='true' /></span>
            <span className='flex min-w-0 flex-col gap-0.5'>
                <span className='truncate text-[13px] text-foreground'>{cluster.name} <span className='font-mono text-[11.5px] text-faint'>{cluster.host}</span></span>
                <span className='truncate text-[12px] text-muted'>{OS_LABEL[cluster.os]} · {cluster.osVersion} · {cluster.runtime}</span>
            </span>
            <span className='hidden min-w-0 flex-col gap-0.5 text-[12px] text-muted md:flex'>
                <span className='truncate'>{cluster.cores} cores · {cluster.memoryGb} GB · {cluster.diskGb >= 1000 ? `${cluster.diskGb / 1000} TB` : `${cluster.diskGb} GB`}</span>
                <span className='truncate'>{gpus}</span>
            </span>
            <span className='hidden flex-col gap-1.5 md:flex'>
                <Meter value={cluster.load} label={`${cluster.name} load`} />
                <span className='text-[11.5px] text-faint'>{cluster.workspaceIds.length} workspaces · {Math.round(cluster.load * 100)}%</span>
            </span>
            <span className='flex flex-col items-end gap-0.5 text-[12px]'>
                <span className='flex items-center gap-1.5 text-foreground/85'><StatusDot tone={TONE[cluster.status]} />{STATE[cluster.status]}</span>
                <span className='text-faint'>{cluster.status === 'offline' ? `seen ${relative(cluster.lastSeenAt)}` : 'now'}</span>
            </span>
        </li>
    );
};

export default ClusterRow;
