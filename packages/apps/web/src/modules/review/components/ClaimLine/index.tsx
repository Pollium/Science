import { STRENGTH_LABEL } from '@/modules/review/utils/labels';
import { Claim } from '@science/contracts/reviews/domain';

const STRENGTH_TONE: Record<Claim['strength'], string> = {
    strong: 'bg-live',
    moderate: 'bg-wait',
    weak: 'bg-stop'
};

const ClaimLine = ({ claim }: { claim: Claim }) => (
    <li className='flex gap-3 border-b border-line px-4 py-3 last:border-b-0'>
        <span className={`mt-1.5 size-2 shrink-0 rounded-full ${STRENGTH_TONE[claim.strength]}`} aria-hidden='true' />
        <div className='flex min-w-0 flex-col gap-1'>
            <p className='font-serif text-[14px] leading-[1.5] text-foreground'>{claim.text}</p>
            <p className='text-[12px] text-muted'><span className='text-foreground/70'>{STRENGTH_LABEL[claim.strength]}</span> · {claim.evidence}</p>
        </div>
    </li>
);

export default ClaimLine;
