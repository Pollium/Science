import { STRENGTH_LABEL } from '@/modules/review/utils/labels';
import { Claim } from '@science/contracts/reviews/domain';

const STRENGTH_TONE: Record<Claim['strength'], string> = {
    strong: 'text-live',
    moderate: 'text-wait',
    weak: 'text-stop'
};

const ClaimLine = ({ claim }: { claim: Claim }) => (
    <li className='flex gap-3 border-b border-line px-4 py-3 last:border-b-0'>
        <div className='flex min-w-0 flex-col gap-1'>
            <p className='text-[13.5px] leading-[1.5] text-foreground'>{claim.text}</p>
            <p className='text-[12px] text-muted'><span className={STRENGTH_TONE[claim.strength]}>{STRENGTH_LABEL[claim.strength]}</span> · {claim.evidence}</p>
        </div>
    </li>
);

export default ClaimLine;
