import StepIcon from '@/modules/chats/components/StepIcon';
import { WorkStep } from '@science/contracts/chats/domain';
import { ReactNode } from 'react';

interface WorkStepRowProps{
    entry: WorkStep | null;
    children: ReactNode;
}

const WorkStepRow = ({ entry, children }: WorkStepRowProps) => (
    <li className='flex items-start gap-3'>
        <span className='relative mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-panel text-muted'>
            <StepIcon entry={entry} className='size-3.5' />
        </span>
        <div className='min-w-0 flex-1'>{children}</div>
    </li>
);

export default WorkStepRow;
