import ClaimLine from '@/modules/review/components/ClaimLine';
import GateList from '@/modules/review/components/GateList';
import Section from '@/shared/components/Section';
import { REVIEW_KIND_LABEL, REVIEW_STATE_LABEL } from '@/modules/review/utils/labels';
import { pipelineById } from '@/mock/pipelines';
import { relative } from '@/shared/utils/format';
import { ReviewItem, ReviewState } from '@science/contracts/reviews/domain';
import { toast } from '@heroui/react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

type Outcome = Exclude<ReviewState, 'waiting'>;

const OUTCOME: Record<Outcome, string> = {
    approved: 'Approved. The fleet will export the bundle and stop spending on this item.',
    changes: 'Sent back to the lead with your note.',
    rejected: 'Rejected. The fleet will record why and not pursue it.'
};

const PILL = 'flex h-9 items-center rounded-full px-4 text-[13px] transition-colors motion-reduce:transition-none disabled:opacity-40';

const ReviewDetail = ({ item }: { item: ReviewItem }) => {
    const [state, setState] = useState<ReviewState>(item.state);
    const [note, setNote] = useState('');
    const pipeline = pipelineById(item.pipelineId);

    const decide = (next: Outcome) => {
        setState(next);
        toast(OUTCOME[next]);
    };

    return (
        <div className='@container w-full'>
            <div className='mx-auto grid w-full max-w-[78rem] gap-8 px-4 py-6 sm:px-6 @4xl:grid-cols-[minmax(0,1fr)_21rem] @4xl:gap-10'>
                <div className='flex min-w-0 flex-col gap-7'>
                    <header className='flex flex-col gap-2'>
                        <span className='flex min-w-0 items-center gap-1 text-[12px] text-muted'>
                            <span className='shrink-0'>{REVIEW_KIND_LABEL[item.kind]} · {relative(item.requestedAt)}</span>
                            {pipeline === undefined ? null : <Link to={`/pipelines/${pipeline.id}`} className='truncate hover:text-foreground hover:underline'>· {pipeline.title}</Link>}
                        </span>
                        <h2 className='text-[20px] font-semibold tracking-[-0.015em]'>{item.title}</h2>
                        <p className='max-w-[48rem] text-[13.5px] leading-[1.6] text-foreground/85'>{item.summary}</p>
                    </header>
                    {item.claims.length === 0 ? null : (
                        <Section title='What the fleet claims'>
                            <ul>{item.claims.map((claim) => <ClaimLine key={claim.id} claim={claim} />)}</ul>
                        </Section>
                    )}
                </div>
                <aside className='flex flex-col gap-7 @4xl:sticky @4xl:top-6 @4xl:self-start'>
                    {state === 'waiting' ? (
                        <section className='flex flex-col gap-3'>
                            <label htmlFor={`note-${item.id}`} className='text-[13px] font-medium'>Your decision</label>
                            <textarea
                                id={`note-${item.id}`}
                                value={note}
                                onChange={(event) => setNote(event.target.value)}
                                rows={3}
                                placeholder='A note for the fleet, needed to send it back'
                                className='resize-none rounded-[1.25rem] bg-foreground/[0.06] px-4 py-3 text-[13.5px] leading-[1.5] outline-none placeholder:text-muted'
                            />
                            <div className='flex flex-wrap items-center gap-1.5'>
                                <button type='button' onClick={() => decide('approved')} className={`${PILL} bg-foreground font-medium text-panel hover:opacity-90`}>Approve</button>
                                <button type='button' disabled={note.trim() === ''} onClick={() => decide('changes')} className={`${PILL} bg-foreground/[0.06] text-foreground hover:bg-foreground/10`}>Send back</button>
                                <button type='button' onClick={() => decide('rejected')} className={`${PILL} ms-auto text-muted hover:bg-foreground/10 hover:text-stop`}>Reject</button>
                            </div>
                        </section>
                    ) : (
                        <p className='rounded-[1.25rem] bg-foreground/[0.06] px-4 py-3 text-[13px] text-muted'>{REVIEW_STATE_LABEL[state]}.</p>
                    )}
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
