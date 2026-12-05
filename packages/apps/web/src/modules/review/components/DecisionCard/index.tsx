import DossierSheet from '@/modules/pipelines/components/DossierSheet';
import ReviewFigure from '@/modules/review/components/ReviewFigure';
import { useDecision } from '@/modules/review/hooks/use-decision';
import { DECISION } from '@/modules/review/utils/decision';
import { REVIEW_STATE_LABEL, STRENGTH_LABEL } from '@/modules/review/utils/labels';
import { ScrollShadow } from '@heroui/react';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { literatureRoutes } from '@science/contracts/literature/routes';
import { paperRoutes } from '@science/contracts/papers/routes';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { ReviewItem } from '@science/contracts/reviews/domain';
import { ArrowUpRight, Check, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

interface DecisionCardProps{
    item: ReviewItem;
    agentName: string;
    isFolded: boolean;
    onFold: (isFolded: boolean) => void;
}

const PERCENT = 100;
const FIGURE_HEIGHT = 112;
const PILL = 'flex h-8 items-center justify-center rounded-full px-3.5 text-[12.5px] transition-colors motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-40';

const Subject = ({ item, onDossier }: { item: ReviewItem; onDossier: () => void }) => {
    const target = { path: { id: item.pipelineId } };
    const questions = useQuery(literatureRoutes.questions, target);
    const drafts = useQuery(paperRoutes.drafts, target);
    const workspaceId = useQuery(pipelineRoutes.read, target).data?.workspaceId ?? null;
    if(item.kind === 'question'){
        const question = questions.data?.find((entry) => entry.isChosen);
        if(question === undefined) return null;

        return (
            <div className='flex flex-col gap-2 rounded-xl bg-foreground/[0.04] px-3.5 py-3'>
                <p className='line-clamp-3 text-[13px] font-medium leading-[1.45] text-foreground'>{question.text}</p>
                <span className='flex items-center gap-2 text-[12px] text-muted'>
                    <span className='tabular-nums'>{question.papersRead} papers · {Math.round(question.dossier.coverage * PERCENT)}% covered</span>
                    <button type='button' onClick={onDossier} className='ms-auto font-medium text-foreground hover:underline'>Read the dossier</button>
                </span>
            </div>
        );
    }
    const draft = drafts.data?.at(-1);
    if(item.kind === 'figure' && item.figure !== null && workspaceId !== null){
        const figure = draft?.figures.find((entry) => entry.path === item.figure);

        return (
            <figure className='flex flex-col gap-2 rounded-xl bg-foreground/[0.04] p-2.5'>
                <div className='rounded-lg bg-paper p-2'><ReviewFigure workspaceId={workspaceId} path={item.figure} alt={figure?.caption ?? item.figure} maxHeight={FIGURE_HEIGHT} /></div>
                <figcaption className='line-clamp-2 px-1 text-[12px] leading-[1.45] text-muted'>
                    {figure === undefined ? <span className='font-medium text-foreground'>{item.figure}</span> : <><span className='font-medium text-foreground'>{figure.label}.</span> {figure.caption}</>}
                </figcaption>
            </figure>
        );
    }

    return (
        <div className='flex flex-col gap-1 rounded-xl bg-foreground/[0.04] px-3.5 py-3'>
            <p className='line-clamp-2 text-[13px] font-medium leading-[1.45] text-foreground'>{item.kind === 'limit' ? item.title : draft?.title ?? item.title}</p>
            <p className='line-clamp-2 text-[12px] leading-[1.5] text-muted'>{item.summary}</p>
        </div>
    );
};

const DecisionCard = ({ item, agentName, isFolded, onFold }: DecisionCardProps) => {
    const { state, signed, isOpen, left, toggle, decide } = useDecision(item);
    const [isDossierOpen, setDossierOpen] = useState(false);
    const [isWriting, setWriting] = useState(false);
    const [note, setNote] = useState('');
    const decision = DECISION[item.kind];

    if(isFolded || !isOpen){
        return (
            <button type='button' onClick={() => onFold(false)} disabled={!isOpen} className='flex h-8 items-center gap-2 glass rounded-full ps-3 pe-2.5 text-[12.5px] shadow-[0_0_0_1px_var(--line),0_10px_24px_-12px_rgba(0,0,0,0.3)] transition-colors hover:bg-raised disabled:cursor-default'>
                <span className={`size-1.5 rounded-full ${isOpen ? 'bg-wait' : 'bg-faint'}`} aria-hidden='true' />
                <span className='font-medium text-foreground'>{isOpen ? decision.approve : REVIEW_STATE_LABEL[state]}</span>
                {isOpen ? <ChevronDown className='size-3.5 text-muted' aria-hidden='true' /> : null}
            </button>
        );
    }

    return (
        <section aria-label={`${agentName} waits for your decision`} className='flex max-h-full w-[22rem] flex-col overflow-hidden glass rounded-2xl shadow-[0_0_0_1px_var(--line),0_24px_48px_-20px_rgba(0,0,0,0.35)]'>
            <header className='flex shrink-0 items-start gap-2 px-4 pt-4 pb-1'>
                <div className='flex min-w-0 flex-1 flex-col gap-1'>
                    <span className='text-[12px] font-medium text-wait'>{agentName} waits for you</span>
                    <h3 className='text-[15px] font-semibold leading-snug tracking-[-0.01em] text-foreground'>{decision.ask}</h3>
                </div>
                <button type='button' onClick={() => onFold(true)} aria-label='Fold' title='Fold' className='grid size-7 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-hover hover:text-foreground'>
                    <ChevronDown className='size-4 rotate-180' aria-hidden='true' />
                </button>
            </header>
            <ScrollShadow hideScrollBar size={24} className='flex min-h-0 flex-1 flex-col gap-3.5 px-4 py-3'>
                <Subject item={item} onDossier={() => setDossierOpen(true)} />
                {item.claims.length === 0 ? null : (
                    <div className='flex flex-col gap-1'>
                        <span className='flex items-baseline justify-between text-[12px] text-muted'>
                            <span>Sign off each claim</span>
                            <span className='tabular-nums'>{signed.length} of {item.claims.length}</span>
                        </span>
                        <ul className='-mx-1 flex flex-col'>
                            {item.claims.map((claim) => {
                                const isSigned = signed.includes(claim.id);

                                return (
                                    <li key={claim.id}>
                                        <button type='button' role='checkbox' aria-checked={isSigned} onClick={() => toggle(claim.id)} className='flex w-full items-start gap-2.5 rounded-lg px-1 py-1.5 text-left transition-colors hover:bg-hover'>
                                            <span className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border transition-colors ${isSigned ? 'border-foreground bg-foreground text-panel' : 'border-foreground/25'}`} aria-hidden='true'>
                                                {isSigned ? <Check className='size-2.5' strokeWidth={3} /> : null}
                                            </span>
                                            <span className='flex min-w-0 flex-col gap-0.5'>
                                                <span className='text-[12.5px] leading-[1.45] text-foreground'>{claim.text}</span>
                                                <span className='text-[11.5px] text-muted'>{STRENGTH_LABEL[claim.strength]}</span>
                                            </span>
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                )}
            </ScrollShadow>
            <div className='flex shrink-0 flex-col gap-1.5 px-4 pt-1 pb-3'>
                <button type='button' disabled={left > 0} onClick={() => decide('approved', '')} className={`${PILL} bg-foreground font-medium text-panel hover:opacity-90`}>{left > 0 ? `Sign off ${left === 1 ? 'the last claim' : `${left} claims`} first` : decision.approve}</button>
                {isWriting ? (
                    <div className='flex flex-col gap-1.5'>
                        <label htmlFor={`fold-note-${item.id}`} className='sr-only'>What the fleet should change</label>
                        <textarea id={`fold-note-${item.id}`} value={note} onChange={(event) => setNote(event.target.value)} rows={2} autoFocus placeholder='What should the fleet change?' className='resize-none rounded-2xl bg-foreground/[0.06] px-3.5 py-2.5 text-[12.5px] leading-[1.5] outline-none placeholder:text-muted' />
                        <div className='grid grid-cols-2 gap-1'>
                            <button type='button' disabled={note.trim() === ''} onClick={() => decide('changes', note)} className={`${PILL} bg-foreground/[0.08] text-foreground hover:bg-foreground/[0.12]`}>Send it back</button>
                            <button type='button' onClick={() => setWriting(false)} className={`${PILL} text-muted hover:bg-foreground/10`}>Cancel</button>
                        </div>
                    </div>
                ) : (
                    <div className='grid grid-cols-2 gap-1'>
                        <button type='button' onClick={() => setWriting(true)} className={`${PILL} bg-foreground/[0.06] text-foreground hover:bg-foreground/10`}>Send back</button>
                        <button type='button' onClick={() => decide('rejected', '')} className={`${PILL} text-muted hover:bg-foreground/10 hover:text-stop`}>Reject</button>
                    </div>
                )}
                <div className='mt-0.5 flex items-center justify-center gap-4 text-[12px] text-muted'>
                    <button type='button' onClick={() => decide('delegated', '')} className='hover:text-foreground'>Let {agentName} decide</button>
                    <Link to={`/review?item=${item.id}`} className='flex items-center gap-1 hover:text-foreground'>
                        Open the full review
                        <ArrowUpRight className='size-3' aria-hidden='true' />
                    </Link>
                </div>
            </div>
            <DossierSheet pipelineId={item.pipelineId} isOpen={isDossierOpen} onClose={() => setDossierOpen(false)} />
        </section>
    );
};

export default DecisionCard;
