import { STATUS_TONE, STATUS_WORD } from '@/modules/clusters/utils/status';
import { toastFailure } from '@/modules/pipelines/utils/copy';
import Meter from '@/shared/components/Meter';
import StatusText from '@/shared/components/StatusText';
import { Popover, toast } from '@heroui/react';
import { useMutation } from '@pollium/readable-react/query/useMutation';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { Cluster } from '@science/contracts/clusters/domain';
import { clusterRoutes } from '@science/contracts/clusters/routes';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { WORKSPACE_MAX_CORES, WORKSPACE_MAX_MEMORY_GB } from '@science/contracts/workspaces/limits';
import { Check, ChevronDown } from 'lucide-react';
import { useState } from 'react';

const SETTLED = new Set(['paused', 'done']);
const SURFACE = 'glass w-[19rem] max-w-[calc(100vw-2rem)] rounded-2xl border border-line p-1.5 shadow-[0_0_0_1px_var(--line),0_24px_48px_-20px_rgba(0,0,0,0.35)] outline-none';
const PILL = 'flex h-8 items-center rounded-full px-3.5 text-[13px] transition-colors motion-reduce:transition-none';

interface MachineRowProps{
    cluster: Cluster;
    isCurrent: boolean;
    isLocked: boolean;
    onPick: (clusterId: string) => void;
}

const MachineRow = ({ cluster, isCurrent, isLocked, onPick }: MachineRowProps) => (
    <button
        type='button'
        aria-current={isCurrent ? 'true' : undefined}
        disabled={!isCurrent && (isLocked || cluster.status === 'offline')}
        onClick={() => onPick(cluster.id)}
        className='grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-hover disabled:opacity-45 disabled:hover:bg-transparent motion-reduce:transition-none'
    >
        <span className='flex min-w-0 items-center gap-1.5 text-[13px] font-medium text-foreground'>
            <span className='truncate'>{cluster.name}</span>
            {isCurrent ? <Check aria-hidden='true' className='size-3.5 shrink-0 text-muted' /> : null}
        </span>
        <span className='text-[12px]'><StatusText tone={STATUS_TONE[cluster.status]}>{STATUS_WORD[cluster.status]}</StatusText></span>
        <Meter value={cluster.load} label={`${cluster.name} load`} />
        <span className='text-right text-[12px] text-muted tabular-nums'>{cluster.cores} cores</span>
    </button>
);

const ClusterSelect = ({ pipeline }: { pipeline: Pipeline }) => {
    const clusters = useQuery(clusterRoutes.list).data ?? [];
    const move = useMutation(pipelineRoutes.move, { path: { id: pipeline.id } });
    const [isOpen, setOpen] = useState(false);
    const [pickedId, setPickedId] = useState<string | null>(null);
    const isStarted = pipeline.workspaceId !== null;
    const isMoving = pipeline.movingTo !== null;
    const isLocked = isStarted && !SETTLED.has(pipeline.status);
    const current = clusters.find((entry) => entry.id === pipeline.clusterId);
    const target = clusters.find((entry) => entry.id === (pipeline.movingTo ?? pickedId));

    const close = (open: boolean) => {
        setOpen(open);
        if(!open) setPickedId(null);
    };

    const run = async (clusterId: string) => {
        close(false);
        try{
            await move.run({ body: { clusterId } });
            toast(isStarted ? 'Moving the workspace. The pipeline stays paused until the copy is checked.' : 'Moved. The fleet starts it on the new machine.');
        }catch(cause: unknown){
            toastFailure(cause);
        }
    };

    const pick = (clusterId: string) => {
        if(clusterId === pipeline.clusterId) return close(false);
        if(isStarted) return setPickedId(clusterId);

        return void run(clusterId);
    };

    return (
        <Popover isOpen={isOpen} onOpenChange={close}>
            <Popover.Trigger
                aria-label={`Machine, ${current?.name ?? 'unknown'}`}
                className={`flex h-8 items-center gap-2.5 rounded-[10px] border border-line bg-band ps-3 pe-2.5 text-[12.5px] font-medium text-foreground outline-none transition-colors hover:bg-raised focus-visible:ring-2 focus-visible:ring-foreground/30 motion-reduce:transition-none ${isMoving ? 'pointer-events-none' : ''}`}
            >
                <span className={isMoving ? 'text-shimmer' : ''}>{isMoving ? `Moving to ${target?.name ?? 'the new machine'}` : current?.name ?? 'Machine'}</span>
                <ChevronDown aria-hidden='true' className={`size-3.5 text-faint transition-transform motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''}`} />
            </Popover.Trigger>
            <Popover.Content placement='bottom start' offset={8} className={SURFACE}>
                <Popover.Dialog aria-label='Move to another machine' className='outline-none'>
                    {pickedId !== null && target !== undefined ? (
                        <div className='flex flex-col gap-3 p-2.5'>
                            <h2 className='text-[14px] font-semibold tracking-[-0.01em] text-foreground'>Move to {target.name}?</h2>
                            <p className='text-[13px] leading-[1.5] text-muted'>The files are copied while the pipeline stays paused, then removed from {current?.name ?? 'the old machine'}. Packages the agents installed inside the container are not copied, and a large workspace can take a while.</p>
                            <div className='flex justify-end gap-2'>
                                <button type='button' autoFocus onClick={() => setPickedId(null)} className={`${PILL} bg-foreground/[0.06] text-foreground hover:bg-foreground/10`}>Cancel</button>
                                <button type='button' onClick={() => void run(pickedId)} className={`${PILL} bg-foreground font-medium text-panel hover:opacity-90`}>Move</button>
                            </div>
                        </div>
                    ) : (
                        <div className='flex flex-col'>
                            {isLocked ? <p className='mx-1 mb-1.5 rounded-lg bg-hover px-2.5 py-2 text-[12px] text-muted'>Pause the pipeline to move it to another machine.</p> : null}
                            {clusters.map((cluster) => <MachineRow key={cluster.id} cluster={cluster} isCurrent={cluster.id === pipeline.clusterId} isLocked={isLocked} onPick={pick} />)}
                            <p className='px-2.5 pb-1 pt-2 text-[12px] text-faint'>Each workspace gets up to {WORKSPACE_MAX_CORES} cores and {WORKSPACE_MAX_MEMORY_GB} GB.</p>
                        </div>
                    )}
                </Popover.Dialog>
            </Popover.Content>
        </Popover>
    );
};

export default ClusterSelect;
