import Dossier from '@/modules/pipelines/components/Dossier';
import { QUESTION_VERDICT } from '@/modules/pipelines/utils/labels';
import { CandidateQuestion } from '@science/contracts/literature/domain';
import { ChevronDown } from 'lucide-react';

const QuestionRow = ({ question }: { question: CandidateQuestion }) => (
    <li className='border-b border-line last:border-b-0'>
        <details className='group'>
            <summary className='flex cursor-pointer list-none items-start gap-4 px-4 py-3 transition-colors hover:bg-hover'>
                <span className='flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:gap-4'>
                    <span className={`shrink-0 pt-px text-[12px] sm:w-[6.5rem] ${QUESTION_VERDICT[question.verdict].tone}`}>{QUESTION_VERDICT[question.verdict].label}</span>
                    <span className='min-w-0 flex-1 text-[13px] leading-[1.5] text-foreground'>{question.text}</span>
                </span>
                <ChevronDown className='mt-0.5 size-4 shrink-0 text-faint transition-transform group-open:rotate-180' aria-hidden='true' />
            </summary>
            <div className='flex flex-col gap-3 pb-4 pe-4 ps-4 sm:ps-[8.5rem]'>
                <p className='text-[12.5px] leading-[1.5] text-foreground/80'>{question.evidence}</p>
                <Dossier pipelineId={question.pipelineId} dossier={question.dossier} />
            </div>
        </details>
    </li>
);

export default QuestionRow;
