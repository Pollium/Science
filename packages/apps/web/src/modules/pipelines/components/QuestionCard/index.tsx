import Dossier from '@/modules/pipelines/components/Dossier';
import Meter from '@/shared/components/Meter';
import { QUESTION_VERDICT } from '@/modules/pipelines/utils/labels';
import { CandidateQuestion } from '@science/contracts/literature/domain';
import { ChevronDown } from 'lucide-react';

const PERCENT = 100;

const QuestionCard = ({ question }: { question: CandidateQuestion }) => (
    <article className='flex flex-col rounded-xl border border-line bg-panel'>
        <div className='flex flex-col gap-3 px-5 pb-4 pt-5'>
            <span className='flex items-baseline gap-2 text-[12px]'>
                <span className={`font-medium ${QUESTION_VERDICT[question.verdict].tone}`}>{QUESTION_VERDICT[question.verdict].label}</span>
                <span className='text-muted'>The question the fleet is answering</span>
            </span>
            <p className='text-balance text-[17px] font-medium leading-[1.45] tracking-[-0.01em] text-foreground'>{question.text}</p>
            <p className='text-[13px] leading-[1.55] text-muted'>{question.evidence}</p>
        </div>
        <details className='group border-t border-line'>
            <summary className='flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1.5 px-5 py-3 text-[12.5px] text-muted hover:text-foreground'>
                <span className='whitespace-nowrap tabular-nums'>{question.papersRead} papers read · {question.dossier.searches} searches</span>
                <span className='flex items-center gap-2 whitespace-nowrap'>
                    <span className='w-24'><Meter value={question.dossier.coverage} label='Estimated coverage of the literature' /></span>
                    <span className='tabular-nums'>{Math.round(question.dossier.coverage * PERCENT)}% coverage</span>
                </span>
                <ChevronDown className='ms-auto size-4 shrink-0 text-faint transition-transform group-open:rotate-180' aria-hidden='true' />
            </summary>
            <div className='px-5 pb-5'><Dossier pipelineId={question.pipelineId} dossier={question.dossier} /></div>
        </details>
    </article>
);

export default QuestionCard;
