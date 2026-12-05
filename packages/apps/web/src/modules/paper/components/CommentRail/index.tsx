import CommentCard from '@/modules/paper/components/CommentCard';
import { PaperComment } from '@science/contracts/reviews/domain';
import { Ref } from 'react';

const UNPLACED = -10_000;

interface CommentRailProps{
    here: PaperComment[];
    pinned: PaperComment[];
    tops: Record<string, number>;
    activeId: string | null;
    railRef: Ref<HTMLDivElement>;
    onWheel: (delta: number) => void;
    cardRef: (id: string) => (node: HTMLElement | null) => void;
    onActivate: (comment: PaperComment) => void;
    onAccept: (comment: PaperComment) => void;
    onDismiss: (comment: PaperComment) => void;
    onUndo: (comment: PaperComment) => void;
}

const CommentRail = ({ here, pinned, tops, activeId, railRef, onWheel, cardRef, onActivate, onAccept, onDismiss, onUndo }: CommentRailProps) => (
    <div ref={railRef} aria-label='Comments' onWheel={(event) => onWheel(event.deltaY)} className='pointer-events-none absolute bottom-0 left-0 top-10 z-20 hidden w-[19rem] max-w-full overflow-hidden lg:block'>
        {pinned.length === 0 ? null : (
            <div className='flex flex-col gap-3 p-4'>
                {pinned.map((comment) => (
                    <div key={comment.id} className='pointer-events-auto'>
                        <CommentCard
                            comment={comment}
                            decision={comment.decision}
                            isActive
                            onActivate={() => onActivate(comment)}
                            onAccept={() => onAccept(comment)}
                            onDismiss={() => onDismiss(comment)}
                            onUndo={() => onUndo(comment)}
                        />
                    </div>
                ))}
            </div>
        )}
        {pinned.length > 0 ? null : here.map((comment) => (
            <CommentCard
                key={comment.id}
                comment={comment}
                decision={comment.decision}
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
);

export default CommentRail;
