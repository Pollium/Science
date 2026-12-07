import Tool from '@/shared/components/Tool';
import { toastFailure } from '@/modules/pipelines/utils/copy';
import { toast } from '@heroui/react';
import { useMutation } from '@pollium/readable-react/query/useMutation';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { Zap } from 'lucide-react';

const AutopilotTool = ({ pipeline }: { pipeline: Pipeline }) => {
    const autopilot = useMutation(pipelineRoutes.autopilot, { path: { id: pipeline.id } });
    const isOn = pipeline.autopilot;

    const press = async () => {
        try{
            await autopilot.run({ body: { autopilot: !isOn } });
            toast(isOn ? 'Autopilot is off. The fleet asks you again.' : 'Autopilot is on. What waits for you is settled now, and you still sign off the paper.');
        }catch(cause: unknown){
            toastFailure(cause);
        }
    };

    return (
        <Tool
            icon={Zap}
            label='Autopilot'
            tone={isOn ? 'solid' : 'ghost'}
            hint={isOn ? 'The fleet settles questions, figures, claims, limits and comments itself. Press to be asked again' : 'Let the fleet settle questions, figures, claims, limits and comments itself. You still sign off the paper'}
            isDisabled={pipeline.status === 'done' || autopilot.loading}
            onPress={() => void press()}
        />
    );
};

export default AutopilotTool;
