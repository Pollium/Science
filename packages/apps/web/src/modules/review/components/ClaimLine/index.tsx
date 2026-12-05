import { STRENGTH_LABEL } from '@/modules/review/utils/labels';
import { Claim } from '@science/contracts/reviews/domain';
import { Check } from 'lucide-react';

interface ClaimLineProps{
    claim: Claim;
    isSigned: boolean;
    isLocked: boolean;
    onToggle: () => void;
}

const STRENGTH_TONE: Record<Claim['strength'], string> = {
    strong: 'text-live',
    moderate: 'text-wait',
    weak: 'text-stop'
};

const ClaimLine = ({ claim, isSigned, isLocked, onToggle }: ClaimLineProps) => (
    <li className='border-b border-line last:border-b-0'>
        <button type='button' role='checkbox' aria-checked={isSigned} disabled={isLocked} onClick={onToggle} className='flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors enabled:hover:bg-hover'>
            <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border transition-colors ${isSigned ? 'border-foreground bg-foreground text-panel' : 'border-foreground/25'}`} aria-hidden='true'>
                {isSigned ? <Check className='size-3' strokeWidth={3} /> : null}
            </span>
            <span className='flex min-w-0 flex-col gap-1'>
                <span className='text-[13.5px] leading-[1.5] text-foreground'>{claim.text}</span>
                <span className='text-[12px] text-muted'><span className={STRENGTH_TONE[claim.strength]}>{STRENGTH_LABEL[claim.strength]}</span> · {claim.evidence}</span>
            </span>
        </button>
    </li>
);

export default ClaimLine;
