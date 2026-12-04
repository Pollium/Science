import ClaimLine from '@/modules/review/components/ClaimLine';
import GateList from '@/modules/review/components/GateList';
import Section from '@/shared/components/Section';
import { REVIEW_KIND_LABEL, REVIEW_STATE_LABEL } from '@/modules/review/utils/labels';
import { pipelineById } from '@/mock/pipelines';
import { relative } from '@/shared/utils/format';
import { ReviewItem, ReviewState } from '@science/contracts/reviews/domain';
import { toast } from '@heroui/react';
import { Check, CornerUpLeft, X } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

const OUTCOME: Record<Exclude<ReviewState, 'waiting'>, string> = {
    approved: 'Approved. The fleet will export the bundle and stop spending on this item.',
    changes: 'Sent back to the lead with your note.',
    rejected: 'Rejected. The fleet will record why and not pursue it.'
};

const ReviewDetail = ({ item }: { item: ReviewItem }) => {
    const [state, setState] = useState<ReviewState>(item.state);
    const [note, setNote] = useState('');
    const pipeline = pipelineById(item.pipelineId);

    const decide = (next: Exclude<ReviewState, 'waiting'>) => {
        setState(next);
        toast(OUTCOME[next]);
    };

    return (
        <div className='mx-auto flex w-full max-w-[46rem] flex-col gap-7 px-4 py-6 sm:px-6'>
            <header className='flex flex-col gap-2'>
                <span className='flex items-center gap-2 text-[12px] text-muted'>
                    {REVIEW_KIND_LABEL[item.kind]} · {relative(item.requestedAt)}
                    {pipeline === undefined ? null : <Link to={`/pipelines/${pipeline.id}`} className='truncate hover:text-foreground hover:underline'>· {pipeline.title}</Link>}
                </span>
                <h2 className='text-[20px] font-semibold tracking-[-0.015em]'>{item.title}</h2>
                <p className='text-[13.5px] leading-[1.6] text-foreground/85'>{item.summary}</p>
            </header>

            {item.claims.length === 0 ? null : (
                <Section title='What the fleet claims' note='Each claim with the evidence behind it. Inferred claims go beyond what was measured.'>
                    <ul>{item.claims.map((claim) => <ClaimLine key={claim.id} claim={claim} />)}</ul>
                </Section>
            )}

            {item.kind === 'paper' ? (
                <Section title='Checks that already ran' note='Automatic gates every paper passes before it reaches you.'>
                    <GateList />
                </Section>
            ) : null}

            {state === 'waiting' ? (
                <section className='flex flex-col gap-3 rounded-lg border border-line p-4'>
                    <label htmlFor={`note-${item.id}`} className='text-[13px] font-medium'>Your decision</label>
                    <textarea
                        id={`note-${item.id}`}
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        rows={3}
                        placeholder='A note for the fleet. Required if you send it back.'
                        className='resize-none rounded-md border border-line bg-panel px-3 py-2 text-[13px] leading-[1.5] outline-none placeholder:text-faint focus:border-foreground/30'
                    />
                    <div className='flex flex-wrap items-center gap-2'>
                        <button type='button' onClick={() => decide('approved')} className='flex h-8 items-center gap-1.5 rounded-md bg-foreground px-3 text-[12.5px] font-medium text-panel hover:opacity-90'>
                            <Check className='size-4' aria-hidden='true' />
                            Approve
                        </button>
                        <button type='button' disabled={note.trim() === ''} onClick={() => decide('changes')} className='flex h-8 items-center gap-1.5 rounded-md border border-line px-3 text-[12.5px] text-foreground hover:bg-hover disabled:opacity-40'>
                            <CornerUpLeft className='size-4' aria-hidden='true' />
                            Send back
                        </button>
                        <button type='button' onClick={() => decide('rejected')} className='ms-auto flex h-8 items-center gap-1.5 rounded-md px-3 text-[12.5px] text-muted hover:bg-hover hover:text-stop'>
                            <X className='size-4' aria-hidden='true' />
                            Reject
                        </button>
                    </div>
                </section>
            ) : (
                <p className='rounded-lg border border-line bg-band px-4 py-3 text-[13px] text-muted'>{REVIEW_STATE_LABEL[state]}.</p>
            )}
        </div>
    );
};

export default ReviewDetail;
