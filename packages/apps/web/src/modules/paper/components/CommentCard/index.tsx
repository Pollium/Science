import { AUTHOR, DECISION_LABEL } from '@/modules/paper/utils/decisions';
import { CommentDecision, PaperComment } from '@science/contracts/reviews/domain';
import { Ref, useState } from 'react';

interface CommentCardProps{
    comment: PaperComment;
    decision: CommentDecision;
    isActive: boolean;
    cardRef?: Ref<HTMLElement>;
    top?: number;
    onActivate: () => void;
    onAccept: () => void;
    onDismiss: () => void;
    onUndo: () => void;
}

const PILL = 'flex h-8 items-center rounded-full px-3.5 text-[12.5px] transition-colors motion-reduce:transition-none';

const CommentCard = ({ comment, decision, isActive, cardRef, top, onActivate, onAccept, onDismiss, onUndo }: CommentCardProps) => {
    const [isReading, setReading] = useState(false);
    const isOpen = decision === 'open';
    const isPlaced = top !== undefined;

    const place = isPlaced ? { transform: `translateY(${top}px)` } : undefined;

    if(!isOpen && !isActive){
        return (
            <article ref={cardRef} onClick={onActivate} style={place} className={`glass pointer-events-auto flex h-10 cursor-pointer items-center gap-2 rounded-full ps-4 pe-1.5 text-[12.5px] shadow-[0_0_0_1px_var(--line),0_8px_22px_-14px_rgba(0,0,0,0.25)] ${isPlaced ? 'absolute left-4 top-0 max-w-[calc(100%-2rem)]' : 'w-fit'}`}>
                <span className='font-medium text-foreground'>{AUTHOR[comment.author]}</span>
                <span className='text-muted'>{DECISION_LABEL[decision]}</span>
                <button type='button' onClick={(event) => { event.stopPropagation(); onUndo(); }} className='ms-1 h-7 rounded-full px-2.5 text-muted transition-colors hover:bg-foreground/10 hover:text-foreground'>Undo</button>
            </article>
        );
    }

    return (
        <article
            ref={cardRef}
            onClick={onActivate}
            style={place}
            className={`glass pointer-events-auto flex flex-col gap-3 rounded-[1.25rem] p-4 transition-[box-shadow,opacity] motion-reduce:transition-none ${isPlaced ? 'absolute inset-x-4 top-0' : ''} ${isActive ? 'shadow-[0_0_0_1px_var(--line),0_18px_40px_-16px_rgba(0,0,0,0.3)]' : 'cursor-pointer shadow-[0_0_0_1px_var(--line),0_10px_28px_-16px_rgba(0,0,0,0.22)] hover:shadow-[0_0_0_1px_var(--line),0_16px_36px_-16px_rgba(0,0,0,0.3)]'} ${isOpen ? '' : 'opacity-75'}`}
        >
            <header className='flex items-baseline gap-2 text-[12.5px]'>
                <span className='font-medium text-foreground'>{AUTHOR[comment.author]}</span>
                {isOpen ? null : <span className='ms-auto shrink-0 text-muted'>{DECISION_LABEL[decision]}</span>}
            </header>
            <p className={`text-[13px] leading-[1.55] text-foreground/85 ${isActive ? '' : 'line-clamp-2'}`}>{comment.body}</p>
            {comment.proposal === '' || !isActive ? null : (
                <button type='button' aria-expanded={isReading} onClick={() => setReading(!isReading)} className='flex flex-col gap-1 rounded-2xl bg-foreground/[0.04] px-3.5 py-3 text-left transition-colors hover:bg-foreground/[0.06]'>
                    <span className='text-[12px] text-muted'>{comment.isRewrite ? 'Suggested rewrite' : 'Proposed change'}</span>
                    <span className={`text-[13px] leading-[1.6] text-foreground ${isReading ? '' : 'line-clamp-3'}`}>{comment.proposal}</span>
                </button>
            )}
            {comment.proposal === '' || !isActive ? null : (
                <div className='flex items-center gap-1'>
                    {isOpen ? (
                        <>
                            <button type='button' onClick={onAccept} className={`${PILL} bg-foreground font-medium text-panel hover:opacity-90`}>{comment.isRewrite ? 'Apply' : 'Approve'}</button>
                            <button type='button' onClick={onDismiss} className={`${PILL} text-muted hover:bg-foreground/10 hover:text-foreground`}>Dismiss</button>
                        </>
                    ) : (
                        <button type='button' onClick={onUndo} className={`${PILL} -ms-1 text-muted hover:bg-foreground/10 hover:text-foreground`}>Undo</button>
                    )}
                </div>
            )}
        </article>
    );
};

export default CommentCard;
