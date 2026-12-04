import CopyField from '@/shared/components/CopyField';
import Dialog from '@/shared/components/Dialog';
import DialogHead from '@/shared/components/DialogHead';
import OsTabs from '@/modules/clusters/components/OsTabs';
import StatusDot from '@/shared/components/StatusDot';
import { OS_STEPS, commandFor, detectOs } from '@/modules/clusters/utils/connect';
import { ClusterOs } from '@science/contracts/clusters/domain';
import { Spinner } from '@heroui/react';
import { useEffect, useState } from 'react';

interface ConnectDialogProps{
    isOpen: boolean;
    onClose: () => void;
}

const TOKEN = 'sct_7Hq2vN9xKpR4mW8c';
const SAMPLE_CALL_IN_MS = 9_000;

const ConnectDialog = ({ isOpen, onClose }: ConnectDialogProps) => {
    const [os, setOs] = useState<ClusterOs>(detectOs());
    const [hasCalledIn, setCalledIn] = useState(false);

    useEffect(() => {
        if(!isOpen) return;

        const id = setTimeout(() => setCalledIn(true), SAMPLE_CALL_IN_MS);

        return () => {
            clearTimeout(id);
            setCalledIn(false);
        };
    }, [isOpen]);

    return (
        <Dialog isOpen={isOpen} onClose={onClose} label='Connect a machine'>
            <DialogHead title='Connect a machine' onClose={onClose} />
            <div className='flex flex-col gap-5 overflow-y-auto px-4 py-5'>
                <p className='text-[13px] leading-[1.55] text-foreground/85'>A server, a workstation or the laptop you are on. The machine calls Science over an outgoing connection, so it works behind a firewall or at home with no ports to open.</p>
                <OsTabs value={os} onChange={setOs} />
                <div className='flex flex-col gap-2'>
                    <CopyField value={commandFor(os, TOKEN)} label='connect command' />
                    <p className='text-[12.5px] leading-[1.5] text-muted'>{OS_STEPS[os]}</p>
                </div>
                <div className='flex items-center gap-3 rounded-lg border border-line px-3 py-3'>
                    {hasCalledIn ? <StatusDot tone='live' /> : <Spinner size='sm' />}
                    {hasCalledIn ? (
                        <span className='flex min-w-0 flex-col'>
                            <span className='text-[13px] text-foreground'>lab-laptop called in</span>
                            <span className='text-[12px] text-muted'>Ubuntu 24.04 · 16 cores · 32 GB · no GPU · Docker 29.5</span>
                        </span>
                    ) : (
                        <span className='flex min-w-0 flex-col'>
                            <span className='text-[13px] text-foreground'>Waiting for the machine to call in</span>
                            <span className='text-[12px] text-muted'>The token works once and expires in 30 minutes.</span>
                        </span>
                    )}
                </div>
                <details className='text-[12.5px] text-muted'>
                    <summary className='cursor-pointer text-foreground'>Prefer Docker, or a shared cluster with Slurm?</summary>
                    <div className='mt-3 flex flex-col gap-2'>
                        <CopyField value={`docker run -d --name science-runner --restart unless-stopped -v /var/run/docker.sock:/var/run/docker.sock ghcr.io/pollium/science-runner ${TOKEN}`} label='docker command' />
                        <p className='leading-[1.5]'>On a cluster where you cannot run Docker, the runner submits each workspace as a Slurm job with Apptainer. Add <code className='font-mono text-[11.5px] text-foreground'>--scheduler slurm</code> to the command above.</p>
                    </div>
                </details>
            </div>
        </Dialog>
    );
};

export default ConnectDialog;
