import { toast } from '@heroui/react';
import { CommentAuthor, PaperComment } from '@science/contracts/reviews/domain';
import { useState } from 'react';

interface CommentCardProps{
    comment: PaperComment;
    isActive: boolean;
    onFocus: () => void;
}

type Decision = 'open' | 'accepted' | 'rejected';

const AUTHOR: Record<CommentAuthor, string> = {
    editor: 'Editor',
    reviewer: 'Reviewer 2',
    figures: 'Figures',
    citations: 'Citations'
};

const DECISION_LABEL: Record<Decision, string> = {
    open: '',
    accepted: 'Accepted',
    rejected: 'Rejected'
};

const PILL = 'flex h-8 items-center rounded-full px-3.5 text-[12.5px] transition-colors motion-reduce:transition-none';

const fileOf = (source: string): string => source.split('/').at(-1) ?? source;

const CommentCard = ({ comment, isActive, onFocus }: CommentCardProps) => {
    const [decision, setDecision] = useState<Decision>('open');
    const [isReading, setReading] = useState(false);

    const decide = (next: Decision) => {
        setDecision(next);
        toast(next === 'accepted' ? 'The writer will apply it to the .tex sources.' : 'Kept in the review notes and left out of the paper.');
    };

    return (
        <article onMouseEnter={onFocus} className={`flex flex-col gap-3 rounded-[1.25rem] bg-panel p-4 transition-shadow motion-reduce:transition-none ${isActive ? 'shadow-[0_0_0_1px_var(--line),0_6px_20px_rgba(0,0,0,0.06)]' : ''} ${decision === 'open' ? '' : 'opacity-60'}`}>
            <header className='flex items-baseline gap-2 text-[12.5px]'>
                <span className='font-medium text-foreground'>{AUTHOR[comment.author]}</span>
                <span className='truncate text-faint'>{fileOf(comment.source)}</span>
                {decision === 'open' ? null : <span className='ms-auto shrink-0 text-muted'>{DECISION_LABEL[decision]}</span>}
            </header>
            <p className='text-[13px] leading-[1.55] text-foreground/85'>{comment.body}</p>
            {comment.proposal === '' ? null : (
                <>
                    <button type='button' aria-expanded={isReading} onClick={() => setReading(!isReading)} className='flex flex-col gap-1 rounded-2xl bg-foreground/[0.04] px-3.5 py-3 text-left transition-colors hover:bg-foreground/[0.06]'>
                        <span className='text-[12px] text-muted'>Suggested rewrite</span>
                        <span className={`text-[13px] leading-[1.6] text-foreground ${isReading ? '' : 'line-clamp-3'}`}>{comment.proposal}</span>
                    </button>
                    {decision === 'open' ? (
                        <div className='flex items-center gap-1'>
                            <button type='button' onClick={() => decide('accepted')} className={`${PILL} bg-foreground font-medium text-panel hover:opacity-90`}>Accept</button>
                            <button type='button' onClick={() => decide('rejected')} className={`${PILL} text-muted hover:bg-foreground/10 hover:text-foreground`}>Reject</button>
                        </div>
                    ) : null}
                </>
            )}
        </article>
    );
};

export default CommentCard;
