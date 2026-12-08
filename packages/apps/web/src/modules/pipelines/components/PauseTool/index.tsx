import { toastFailure } from '@/modules/pipelines/utils/copy';
import { toast } from '@heroui/react';
import { useMutation } from '@pollium/readable-react/query/useMutation';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { Pause, Play } from 'lucide-react';

const PILL = 'flex h-8 shrink-0 items-center gap-1.5 rounded-full text-[12.5px] font-medium transition-colors disabled:opacity-40 motion-reduce:transition-none';

const PauseTool = ({ pipeline }: { pipeline: Pipeline }) => {
    const target = { path: { id: pipeline.id } };
    const pause = useMutation(pipelineRoutes.pause, target);
    const resume = useMutation(pipelineRoutes.resume, target);
    const isPaused = pipeline.status === 'paused';

    const press = async () => {
        try{
            if(isPaused){
                await resume.run();
                toast('Resumed. Every agent picks up where it stopped.');
                return;
            }
            await pause.run();
            toast('Paused. The agents stop, and commands already running keep going until they finish.');
        }catch(cause: unknown){
            toastFailure(cause);
        }
    };

    if(isPaused){
        return (
            <button type='button' title='Start every agent where it stopped' disabled={resume.loading || pipeline.movingTo !== null} onClick={() => void press()} className={`${PILL} bg-foreground ps-3 pe-3.5 text-panel hover:opacity-90`}>
                <Play aria-hidden='true' className='size-3.5 fill-current' />
                <span className='hidden md:inline'>Resume</span>
            </button>
        );
    }

    return (
        <button type='button' title='Pause every agent. Commands already running keep going' disabled={pipeline.status === 'done' || pause.loading} onClick={() => void press()} className={`${PILL} bg-pressed ps-3 pe-3.5 text-foreground hover:bg-foreground/15`}>
            <Pause aria-hidden='true' className='size-3.5 fill-current' />
            <span className='hidden md:inline'>Pause</span>
        </button>
    );
};

export default PauseTool;
