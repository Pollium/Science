import Meter from '@/shared/components/Meter';
import { papersOf } from '@/mock/literature';
import { CandidateQuestion, QuestionVerdict } from '@science/contracts/literature/domain';

const verdictLabel = (question: CandidateQuestion): string => {
    if(question.verdict === 'answered') return 'Answered in prior work';
    if(question.verdict === 'partial') return 'Partly answered';

    return `Unanswered in ${question.dossier.sources.length} sources`;
};

const VERDICT_TONE: Record<QuestionVerdict, string> = {
    open: 'border-live/40 text-live',
    answered: 'border-line text-muted',
    partial: 'border-wait/40 text-wait'
};

const QuestionCard = ({ question }: { question: CandidateQuestion }) => (
    <li className={`flex flex-col gap-2 rounded-lg border p-4 ${question.isChosen ? 'border-foreground/35 bg-band' : 'border-line'}`}>
        <div className='flex items-center gap-2'>
            <span className={`inline-flex h-[22px] items-center rounded-full border px-2 text-[11.5px] ${VERDICT_TONE[question.verdict]}`}>{verdictLabel(question)}</span>
            {question.isChosen ? <span className='text-[12px] font-medium text-foreground'>Chosen</span> : null}
            <span className='ms-auto text-[12px] text-faint'>{question.papersRead} papers read</span>
        </div>
        <p className='font-serif text-[15px] leading-[1.45] text-foreground'>{question.text}</p>
        <p className='text-[12.5px] leading-[1.5] text-muted'>{question.evidence}</p>
        <details className='group mt-1 rounded-md border border-line bg-panel'>
            <summary className='flex cursor-pointer list-none items-center gap-3 px-3 py-2 text-[12px] text-muted'>
                <span className='font-medium text-foreground'>Novelty dossier</span>
                <span>{question.dossier.searches} searches</span>
                <span className='flex w-28 items-center gap-2'><Meter value={question.dossier.coverage} label='Estimated coverage of the literature' /></span>
                <span className='tabular-nums'>{Math.round(question.dossier.coverage * 100)}% coverage</span>
                <span className='ms-auto text-faint group-open:hidden'>Show</span>
            </summary>
            <div className='flex flex-col gap-3 border-t border-line px-3 py-3 text-[12.5px]'>
                <p className='text-muted'>Searched {question.dossier.sources.join(', ')}. Coverage is estimated from how fast new relevant papers stopped appearing as the searches widened.{question.dossier.unreadable === 0 ? '' : ` ${question.dossier.unreadable} paywalled papers could not be read in full and are listed in the workspace.`}</p>
                <div className='flex flex-col gap-1'>
                    <span className='text-foreground'>Closest prior work</span>
                    <ul className='flex flex-col gap-1 text-muted'>
                        {papersOf(question.dossier.closestIds).map((paper) => <li key={paper.id}>{paper.authors} ({paper.year}), <span className='italic'>{paper.title}</span></li>)}
                    </ul>
                </div>
            </div>
        </details>
    </li>
);

export default QuestionCard;
