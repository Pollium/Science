import Tool from '@/shared/components/Tool';
import { toastFailure } from '@/modules/pipelines/utils/copy';
import { toast } from '@heroui/react';
import { useMutation } from '@pollium/readable-react/query/useMutation';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { Pause, Play } from 'lucide-react';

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
            toast('Paused. The containers keep their files and resume where they stopped.');
        }catch(cause: unknown){
            toastFailure(cause);
        }
    };

    if(isPaused) return <Tool icon={Play} label='Resume' hint='Start every agent where it stopped' isDisabled={resume.loading || pipeline.movingTo !== null} onPress={() => void press()} />;

    return <Tool icon={Pause} label='Pause' hint='Pause every agent and stop the containers' isDisabled={pipeline.status === 'done' || pause.loading} onPress={() => void press()} />;
};

export default PauseTool;
