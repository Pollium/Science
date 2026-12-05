import CopyField from '@/shared/components/CopyField';
import Dialog from '@/shared/components/Dialog';
import DialogHead from '@/shared/components/DialogHead';
import OsTabs from '@/modules/clusters/components/OsTabs';
import { OS_STEPS, detectOs } from '@/modules/clusters/utils/connect';
import { clusterCopy } from '@/modules/clusters/utils/copy';
import { factsLine } from '@/modules/clusters/utils/facts';
import { ClusterOs } from '@science/contracts/clusters/domain';
import { clusterRoutes } from '@science/contracts/clusters/routes';
import { ScrollShadow, Spinner } from '@heroui/react';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { useState } from 'react';

interface ConnectDialogProps{
    isOpen: boolean;
    onClose: () => void;
}

const CALL_IN_POLL_MS = 2_000;

const ConnectDialog = ({ isOpen, onClose }: ConnectDialogProps) => {
    const [os, setOs] = useState<ClusterOs>(detectOs());
    const grant = useQuery(clusterRoutes.connect, {}, { enabled: isOpen, fresh: true, keepMs: 0 });
    const connection = useQuery(clusterRoutes.connection, { path: { id: grant.data?.id } }, { enabled: isOpen, keepMs: 0, pollMs: (state) => state?.cluster === null ? CALL_IN_POLL_MS : false });
    const cluster = connection.data?.cluster ?? null;
    const failure = clusterCopy(grant.error);

    return (
        <Dialog isOpen={isOpen} onClose={onClose} label='Connect a machine'>
            <DialogHead title='Connect a machine' onClose={onClose} />
            <ScrollShadow hideScrollBar size={28} className='flex flex-col gap-5 px-4 py-5'>
                <p className='text-[13px] leading-[1.55] text-foreground/85'>A server, a workstation or the laptop you are on. The machine calls Science over an outgoing connection, so it works behind a firewall or at home with no ports to open.</p>
                <OsTabs value={os} onChange={setOs} />
                <div className='flex flex-col gap-2'>
                    <CopyField value={grant.data?.commands[os] ?? ''} label='connect command' />
                    <p className='text-[12.5px] leading-[1.5] text-muted'>{failure ?? OS_STEPS[os]}</p>
                </div>
                <div className='flex items-center gap-3 rounded-lg border border-line px-3 py-3'>
                    {cluster === null ? <Spinner size='sm' /> : null}
                    {cluster === null ? (
                        <span className='flex min-w-0 flex-col'>
                            <span className='text-[13px] text-foreground'>Waiting for the machine to call in</span>
                            <span className='text-[12px] text-muted'>The token works once and expires in 30 minutes.</span>
                        </span>
                    ) : (
                        <span className='flex min-w-0 flex-col'>
                            <span className='text-[13px] text-foreground'>{cluster.host} <span className='text-live'>connected</span></span>
                            <span className='text-[12px] text-muted'>{factsLine(cluster)}</span>
                        </span>
                    )}
                </div>
                <details className='text-[12.5px] text-muted'>
                    <summary className='cursor-pointer text-foreground'>Prefer Docker, or a shared cluster with Slurm?</summary>
                    <div className='mt-3 flex flex-col gap-2'>
                        <CopyField value={grant.data?.commands.docker ?? ''} label='docker command' />
                        <p className='leading-[1.5]'>On a cluster where you cannot run Docker, the runner submits each workspace as a Slurm job with Apptainer. Add <code className='text-foreground'>--scheduler slurm</code> to the command above.</p>
                    </div>
                </details>
            </ScrollShadow>
        </Dialog>
    );
};

export default ConnectDialog;
