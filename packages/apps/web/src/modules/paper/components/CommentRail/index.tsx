import CommentCard from '@/modules/paper/components/CommentCard';
import { AUTHOR, Decision } from '@/modules/paper/utils/decisions';
import { nameOf } from '@/modules/paper/utils/tree';
import { ScrollShadow } from '@heroui/react';
import { PaperComment } from '@science/contracts/reviews/domain';
import { Ref } from 'react';

const UNPLACED = -10_000;

interface CommentRailProps{
    here: PaperComment[];
    elsewhere: PaperComment[];
    tops: Record<string, number>;
    activeId: string | null;
    decisions: Record<string, Decision>;
    railRef: Ref<HTMLDivElement>;
    onWheel: (delta: number) => void;
    cardRef: (id: string) => (node: HTMLElement | null) => void;
    onActivate: (comment: PaperComment) => void;
    onOpen: (comment: PaperComment) => void;
    onAccept: (comment: PaperComment) => void;
    onDismiss: (comment: PaperComment) => void;
    onUndo: (comment: PaperComment) => void;
}

const CommentRail = ({ here, elsewhere, tops, activeId, decisions, railRef, onWheel, cardRef, onActivate, onOpen, onAccept, onDismiss, onUndo }: CommentRailProps) => (
    <div className='flex min-h-0 flex-1 flex-col'>
        <div ref={railRef} onWheel={(event) => onWheel(event.deltaY)} className='relative min-h-0 flex-1 overflow-hidden'>
            {here.length === 0 ? <p className='px-5 py-6 text-[13px] text-muted'>No comments on this file.</p> : null}
            {here.map((comment) => (
                <CommentCard
                    key={comment.id}
                    comment={comment}
                    decision={decisions[comment.id] ?? 'open'}
                    isActive={activeId === comment.id}
                    cardRef={cardRef(comment.id)}
                    top={tops[comment.id] ?? UNPLACED}
                    onActivate={() => onActivate(comment)}
                    onAccept={() => onAccept(comment)}
                    onDismiss={() => onDismiss(comment)}
                    onUndo={() => onUndo(comment)}
                />
            ))}
        </div>
        {elsewhere.length === 0 ? null : (
            <section aria-label='Comments in other files' className='flex max-h-[42%] shrink-0 flex-col border-t border-line'>
                <ScrollShadow hideScrollBar size={20} className='min-h-0 px-2 py-2'>
                    <ul className='flex flex-col'>
                        {elsewhere.map((comment) => (
                            <li key={comment.id}>
                                <button type='button' onClick={() => onOpen(comment)} className={`flex w-full flex-col gap-0.5 rounded-xl px-3 py-2 text-left transition-colors hover:bg-hover ${(decisions[comment.id] ?? 'open') === 'open' ? '' : 'opacity-60'}`}>
                                    <span className='flex items-baseline gap-2 text-[12.5px]'>
                                        <span className='font-medium text-foreground'>{AUTHOR[comment.author]}</span>
                                        <span className='truncate text-faint'>{nameOf(comment.file)}</span>
                                    </span>
                                    <span className='line-clamp-1 text-[12.5px] text-muted'>{comment.body}</span>
                                </button>
                            </li>
                        ))}
                    </ul>
                </ScrollShadow>
            </section>
        )}
    </div>
);

export default CommentRail;
