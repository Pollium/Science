import ClaimLine from '@/modules/review/components/ClaimLine';
import GateList from '@/modules/review/components/GateList';
import ReviewSubject from '@/modules/review/components/ReviewSubject';
import Section from '@/shared/components/Section';
import { DECISION } from '@/modules/review/utils/decision';
import { REVIEW_KIND_LABEL, REVIEW_STATE_LABEL } from '@/modules/review/utils/labels';
import { pipelineById } from '@/mock/pipelines';
import { relative } from '@/shared/utils/format';
import { ReviewItem, ReviewState } from '@science/contracts/reviews/domain';
import { toast } from '@heroui/react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

type Outcome = Exclude<ReviewState, 'waiting'>;

const TOAST: Record<Outcome, string> = {
    approved: 'Approved. The fleet carries on from here.',
    changes: 'Sent back to the lead with your note.',
    rejected: 'Rejected. The fleet records why and does not pursue it.'
};

const PILL = 'flex h-9 items-center justify-center rounded-full px-4 text-[13px] transition-colors motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-40';

const ReviewDetail = ({ item }: { item: ReviewItem }) => {
    const [state, setState] = useState<ReviewState>(item.state);
    const [note, setNote] = useState('');
    const [isWriting, setWriting] = useState(false);
    const [signed, setSigned] = useState<string[]>([]);
    const pipeline = pipelineById(item.pipelineId);
    const decision = DECISION[item.kind];
    const isOpen = state === 'waiting';
    const left = item.claims.length - signed.length;

    const toggle = (id: string) => setSigned(signed.includes(id) ? signed.filter((entry) => entry !== id) : [...signed, id]);

    const decide = (next: Outcome) => {
        setState(next);
        toast(TOAST[next]);
    };

    return (
        <div className='@container w-full'>
            <div className='mx-auto grid w-full max-w-[80rem] gap-8 px-4 py-6 sm:px-6 @4xl:grid-cols-[minmax(0,1fr)_22rem] @4xl:gap-10'>
                <div className='flex min-w-0 flex-col gap-8'>
                    <header className='flex flex-col gap-2'>
                        <span className='flex min-w-0 items-center gap-1 text-[12px] text-muted'>
                            <span className='shrink-0'>{REVIEW_KIND_LABEL[item.kind]} · {relative(item.requestedAt)}</span>
                            {pipeline === undefined ? null : <Link to={`/pipelines/${pipeline.id}`} className='truncate hover:text-foreground hover:underline'>· {pipeline.title}</Link>}
                        </span>
                        <h2 className='text-[22px] font-semibold tracking-[-0.02em]'>{item.title}</h2>
                        <p className='max-w-[48rem] text-[13.5px] leading-[1.6] text-foreground/80'>{item.summary}</p>
                    </header>
                    <section aria-label={decision.subject} className='flex flex-col gap-2.5'>
                        <h3 className='text-[13px] font-medium text-foreground'>{decision.subject}</h3>
                        <ReviewSubject item={item} />
                    </section>
                    {item.claims.length === 0 ? null : (
                        <Section title={isOpen ? 'Sign off each claim' : 'Claims you signed off'} aside={isOpen ? <span className='text-[12.5px] text-muted tabular-nums'>{signed.length} of {item.claims.length}</span> : null}>
                            <ul>{item.claims.map((claim) => <ClaimLine key={claim.id} claim={claim} isSigned={!isOpen || signed.includes(claim.id)} isLocked={!isOpen} onToggle={() => toggle(claim.id)} />)}</ul>
                        </Section>
                    )}
                </div>
                <aside className='flex flex-col gap-8 @4xl:sticky @4xl:top-6 @4xl:self-start'>
                    <section aria-label='Your decision' className='flex flex-col gap-4 rounded-2xl border border-line p-5'>
                        <div className='flex flex-col gap-1.5'>
                            <span className={`text-[12px] font-medium ${isOpen ? 'text-wait' : 'text-muted'}`}>{isOpen ? 'Your decision' : REVIEW_STATE_LABEL[state]}</span>
                            <h3 className='text-[17px] font-semibold leading-snug tracking-[-0.01em]'>{decision.ask}</h3>
                            <p className='text-[13px] leading-[1.55] text-muted'>{decision.outcome}</p>
                        </div>
                        {isOpen ? (
                            <>
                                <button type='button' disabled={left > 0} onClick={() => decide('approved')} className={`${PILL} bg-foreground font-medium text-panel hover:opacity-90`}>{decision.approve}</button>
                                {left > 0 ? <p className='-mt-2 text-center text-[12px] text-muted'>Sign off {left === 1 ? 'the last claim' : `the ${left} claims`} first</p> : null}
                                {isWriting ? (
                                    <div className='flex flex-col gap-2'>
                                        <label htmlFor={`note-${item.id}`} className='sr-only'>What the fleet should change</label>
                                        <textarea id={`note-${item.id}`} value={note} onChange={(event) => setNote(event.target.value)} rows={3} autoFocus placeholder='What should the fleet change?' className='resize-none rounded-[1.25rem] bg-foreground/[0.06] px-4 py-3 text-[13.5px] leading-[1.5] outline-none placeholder:text-muted' />
                                        <div className='flex gap-1.5'>
                                            <button type='button' disabled={note.trim() === ''} onClick={() => decide('changes')} className={`${PILL} flex-1 bg-foreground/[0.08] text-foreground hover:bg-foreground/[0.12]`}>Send it back</button>
                                            <button type='button' onClick={() => setWriting(false)} className={`${PILL} text-muted hover:bg-foreground/10`}>Cancel</button>
                                        </div>
                                    </div>
                                ) : (
                                    <div className='grid grid-cols-2 gap-1.5'>
                                        <button type='button' onClick={() => setWriting(true)} className={`${PILL} bg-foreground/[0.06] text-foreground hover:bg-foreground/10`}>Send back</button>
                                        <button type='button' onClick={() => decide('rejected')} className={`${PILL} text-muted hover:bg-foreground/10 hover:text-stop`}>Reject</button>
                                    </div>
                                )}
                            </>
                        ) : null}
                    </section>
                    {item.kind === 'paper' ? (
                        <Section title='Checks that already ran'>
                            <GateList />
                        </Section>
                    ) : null}
                </aside>
            </div>
        </div>
    );
};

export default ReviewDetail;
