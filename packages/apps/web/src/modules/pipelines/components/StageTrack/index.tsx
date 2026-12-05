import { StatusTone } from '@/shared/components/StatusText';
import { stageLabel } from '@/modules/pipelines/utils/labels';
import { PipelineKind, Stage } from '@science/contracts/pipelines/domain';

interface StageTrackProps{
    kind: PipelineKind;
    stages: Stage[];
    tone: StatusTone;
    isCompact?: boolean;
    isLabelFirst?: boolean;
}

const ACTIVE_BAR: Record<StatusTone, string> = {
    live: 'bg-live',
    wait: 'bg-wait',
    stop: 'bg-stop',
    idle: 'bg-muted',
    done: 'bg-foreground/55'
};

const ACTIVE_LABEL: Record<StatusTone, string> = {
    live: 'text-live',
    wait: 'text-wait',
    stop: 'text-stop',
    idle: 'text-muted',
    done: 'text-muted'
};

const barOf = (stage: Stage, tone: StatusTone): string => {
    if(stage.state === 'done') return 'bg-foreground/55';

    return stage.state === 'active' ? ACTIVE_BAR[tone] : 'bg-pressed';
};

const StageTrack = ({ kind, stages, tone, isCompact = false, isLabelFirst = false }: StageTrackProps) => {
    const position = stages.findIndex((stage) => stage.state === 'active');
    const active = stages[position];
    const label = active === undefined ? 'Complete' : stageLabel(kind, active.id);

    return (
        <span className={`flex items-center gap-2.5 ${isLabelFirst ? 'lg:flex-row-reverse' : ''}`}>
            <ol className='flex items-center gap-[3px]' aria-label='Stages'>
                {stages.map((stage) => (
                    <li key={stage.id} title={stageLabel(kind, stage.id)} aria-current={stage.state === 'active' ? 'step' : undefined} className={`h-1 rounded-full ${isCompact ? 'w-3' : 'w-7'} ${barOf(stage, tone)}`}>
                        <span className='sr-only'>{stageLabel(kind, stage.id)}</span>
                    </li>
                ))}
            </ol>
            <span className={`truncate text-[12px] ${isCompact ? 'w-[6.5rem] text-muted' : 'font-medium'}`}>
                <span className={isCompact ? '' : ACTIVE_LABEL[tone]}>{label}</span>
                {isCompact || active === undefined ? null : <span className='font-normal text-faint'> · {position + 1} of {stages.length}</span>}
            </span>
        </span>
    );
};

export default StageTrack;
