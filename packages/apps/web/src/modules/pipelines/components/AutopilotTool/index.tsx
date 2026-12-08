import { toastFailure } from '@/modules/pipelines/utils/copy';
import { toast } from '@heroui/react';
import { useMutation } from '@pollium/readable-react/query/useMutation';
import { Pipeline } from '@science/contracts/pipelines/domain';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { Zap } from 'lucide-react';

const HINT = 'Autopilot settles questions, figures, claims, limits and comments on the paper as the fleet raises them. The paper stays yours to sign off.';
const SIDE = 'relative z-10 flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[7px] px-3 text-[12.5px] font-medium transition-colors motion-reduce:transition-none';

const AutopilotTool = ({ pipeline }: { pipeline: Pipeline }) => {
    const autopilot = useMutation(pipelineRoutes.autopilot, { path: { id: pipeline.id } });
    const isOn = pipeline.autopilot;
    const isDisabled = pipeline.status === 'done' || autopilot.loading;

    const set = async (next: boolean) => {
        if(next === isOn) return;
        try{
            await autopilot.run({ body: { autopilot: next } });
            toast(next ? 'Autopilot is on. What waits for you is settled now, and you still sign off the paper.' : 'Autopilot is off. The fleet asks you again.');
        }catch(cause: unknown){
            toastFailure(cause);
        }
    };

    return (
        <div role='radiogroup' aria-label='Autopilot' title={HINT} data-on={isOn} className='autopilot-ring relative grid h-8 shrink-0 grid-cols-2 rounded-[10px] border border-line bg-band p-[3px]'>
            <span aria-hidden='true' className={`absolute inset-y-[3px] start-[3px] w-[calc(50%-3px)] rounded-[7px] transition-[transform,background-color,box-shadow] duration-300 ease-emphasized motion-reduce:transition-none ${isOn ? 'translate-x-full bg-foreground shadow-[0_0_18px_color-mix(in_oklab,var(--foreground)_28%,transparent)]' : 'bg-pressed'}`} />
            <button type='button' role='radio' aria-checked={!isOn} disabled={isDisabled} onClick={() => void set(false)} className={`${SIDE} ${isOn ? 'text-muted hover:text-foreground' : 'text-foreground'}`}>Ask me</button>
            <button type='button' role='radio' aria-checked={isOn} disabled={isDisabled} onClick={() => void set(true)} className={`${SIDE} ${isOn ? 'text-panel' : 'text-muted hover:text-foreground'}`}>
                <Zap aria-hidden='true' className='size-3.5' />
                Autopilot
            </button>
        </div>
    );
};

export default AutopilotTool;
