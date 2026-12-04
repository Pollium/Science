import CommentCard from '@/modules/pipelines/components/CommentCard';
import { count } from '@/shared/utils/format';
import { PaperDraft } from '@science/contracts/papers/domain';
import { PaperComment } from '@science/contracts/reviews/domain';
import { useState } from 'react';

interface PaperViewProps{
    draft: PaperDraft;
    comments: PaperComment[];
    templateName: string;
}

const PaperView = ({ draft, comments, templateName }: PaperViewProps) => {
    const [activeAnchor, setActiveAnchor] = useState<string | null>(null);
    const marked = new Set(comments.map((comment) => comment.anchor));
    const tone = (anchor: string) => {
        if(!marked.has(anchor)) return '';

        return activeAnchor === anchor ? 'bg-wait/25' : 'bg-wait/10';
    };

    return (
        <div className='flex min-h-0 flex-1 flex-col overflow-y-auto bg-band xl:flex-row'>
            <div className='flex min-w-0 flex-1 justify-center px-3 py-6 sm:px-6'>
                <article className='w-full max-w-[44rem] rounded-sm bg-paper px-6 py-10 text-ink shadow-[0_1px_3px_rgba(0,0,0,0.08),0_8px_30px_rgba(0,0,0,0.06)] sm:px-14 sm:py-14'>
                    <h1 className='text-balance text-center font-serif text-[22px] font-semibold leading-[1.25]'>{draft.title}</h1>
                    <p className='mt-3 text-center font-serif text-[13px] italic text-ink/60'>{draft.authors}</p>
                    <section className='mx-auto mt-8 max-w-[34rem]'>
                        <h2 className='text-center font-serif text-[13px] font-semibold'>Abstract</h2>
                        <p className='mt-2 text-justify font-serif text-[13.5px] leading-[1.6] hyphens-auto'>{draft.abstract}</p>
                    </section>
                    {draft.sections.map((section) => (
                        <section key={section.heading} className='mt-8'>
                            <h2 className='font-serif text-[15px] font-semibold'>{section.heading}</h2>
                            {section.paragraphs.map((paragraph) => (
                                <p key={paragraph.id} onMouseEnter={() => setActiveAnchor(paragraph.id)} className={`mt-3 rounded-sm text-justify font-serif text-[14px] leading-[1.65] hyphens-auto transition-colors ${tone(paragraph.id)}`}>
                                    {paragraph.text}
                                </p>
                            ))}
                        </section>
                    ))}
                    {draft.figures.map((figure) => (
                        <figure key={figure.id} onMouseEnter={() => setActiveAnchor(figure.id)} className={`mt-8 rounded-sm transition-colors ${tone(figure.id)}`}>
                            <img src={`/figures/${figure.id}.svg`} alt='' className='mx-auto w-full max-w-[34rem]' />
                            <figcaption className='mt-3 text-justify font-serif text-[12.5px] leading-[1.55]'>
                                <span className='font-semibold'>{figure.label}.</span> {figure.caption}
                            </figcaption>
                        </figure>
                    ))}
                    <p className='mt-10 text-center font-sans text-[11px] text-ink/40'>{templateName} · {count(draft.words)} words · {draft.pages} pages · built with latexmk</p>
                </article>
            </div>
            <aside aria-label='Comments from the fleet' className='flex shrink-0 flex-col gap-3 px-3 pb-6 sm:px-6 xl:w-[22rem] xl:py-6 xl:ps-0'>
                <h3 className='text-[12.5px] font-medium text-muted'>{comments.length === 0 ? 'No open comments' : `${comments.length} comments from the fleet`}</h3>
                {comments.map((comment) => (
                    <CommentCard key={comment.id} comment={comment} isActive={activeAnchor === comment.anchor} onFocus={() => setActiveAnchor(comment.anchor)} />
                ))}
            </aside>
        </div>
    );
};

export default PaperView;
