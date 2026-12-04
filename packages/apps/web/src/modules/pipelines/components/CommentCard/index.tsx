import { toast } from '@heroui/react';
import { CommentAuthor, PaperComment } from '@science/contracts/reviews/domain';
import { Check, X } from 'lucide-react';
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

const CommentCard = ({ comment, isActive, onFocus }: CommentCardProps) => {
    const [decision, setDecision] = useState<Decision>('open');

    const decide = (next: Decision) => {
        setDecision(next);
        toast(next === 'accepted' ? 'The writer will apply it to the .tex sources.' : 'Kept in the review notes and left out of the paper.');
    };

    return (
        <article onMouseEnter={onFocus} className={`flex flex-col gap-2 rounded-lg border bg-raised p-3 transition-colors ${isActive ? 'border-foreground/30' : 'border-line'} ${decision === 'open' ? '' : 'opacity-60'}`}>
            <header className='flex items-center gap-2 text-[12px]'>
                <span className='font-medium text-foreground'>{AUTHOR[comment.author]}</span>
                {decision === 'open' ? null : <span className='text-muted'>· {DECISION_LABEL[decision]}</span>}
                <span className='ms-auto truncate font-mono text-[11px] text-faint'>{comment.source}</span>
            </header>
            <p className='text-[12.5px] leading-[1.5] text-foreground/85'>{comment.body}</p>
            {comment.proposal === '' ? null : (
                <>
                    <p className='rounded-md border-s-2 border-live bg-band px-2.5 py-2 font-serif text-[13px] leading-[1.55] text-foreground'>{comment.proposal}</p>
                    {decision === 'open' ? (
                        <div className='flex items-center gap-1'>
                            <button type='button' onClick={() => decide('accepted')} className='flex h-7 items-center gap-1.5 rounded-md bg-foreground px-2.5 text-[12px] font-medium text-panel hover:opacity-90'>
                                <Check className='size-3.5' aria-hidden='true' />
                                Accept
                            </button>
                            <button type='button' onClick={() => decide('rejected')} className='flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[12px] text-muted hover:bg-hover hover:text-foreground'>
                                <X className='size-3.5' aria-hidden='true' />
                                Reject
                            </button>
                        </div>
                    ) : null}
                </>
            )}
        </article>
    );
};

export default CommentCard;
