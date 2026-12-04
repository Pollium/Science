import { stageLabel } from '@/modules/pipelines/utils/labels';
import { PipelineKind, Stage } from '@science/contracts/pipelines/domain';

interface StageTrackProps{
    kind: PipelineKind;
    stages: Stage[];
    isCompact?: boolean;
}

const BAR: Record<Stage['state'], string> = {
    done: 'bg-foreground/45',
    active: 'bg-foreground animate-pulse-dot',
    next: 'bg-pressed'
};

const LABEL: Record<Stage['state'], string> = {
    done: 'text-muted',
    active: 'font-medium text-foreground',
    next: 'text-faint'
};

const StageTrack = ({ kind, stages, isCompact = false }: StageTrackProps) => {
    const active = stages.find((stage) => stage.state === 'active');

    if(isCompact){
        return (
            <span className='flex items-center gap-2' aria-label={active === undefined ? 'Complete' : `Stage ${stageLabel(kind, active.id)}`}>
                <span className='flex items-center gap-[3px]' aria-hidden='true'>
                    {stages.map((stage) => <span key={stage.id} className={`h-1 w-3 rounded-full ${BAR[stage.state]}`} />)}
                </span>
                <span className='w-[6.5rem] truncate text-[12px] text-muted'>{active === undefined ? 'Complete' : stageLabel(kind, active.id)}</span>
            </span>
        );
    }

    return (
        <ol className='grid grid-cols-7 gap-1.5' aria-label='Stages'>
            {stages.map((stage) => (
                <li key={stage.id} aria-current={stage.state === 'active' ? 'step' : undefined} className='flex min-w-0 flex-col gap-1.5'>
                    <span className={`h-1 rounded-full ${BAR[stage.state]}`} aria-hidden='true' />
                    <span className={`truncate text-[11.5px] ${LABEL[stage.state]}`}>{stageLabel(kind, stage.id)}</span>
                </li>
            ))}
        </ol>
    );
};

export default StageTrack;
