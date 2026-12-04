import { KIND_ICON, KIND_LABEL } from '@/modules/pipelines/utils/labels';
import { PipelineKind } from '@science/contracts/pipelines/domain';

const KindChip = ({ kind }: { kind: PipelineKind }) => {
    const Icon = KIND_ICON[kind];

    return (
        <span className='inline-flex h-[22px] shrink-0 items-center gap-1.5 rounded-full border border-line px-2 text-[11.5px] text-muted'>
            <Icon className='size-3' aria-hidden='true' />
            {KIND_LABEL[kind]}
        </span>
    );
};

export default KindChip;
