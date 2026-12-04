import PaperLine from '@/modules/pipelines/components/PaperLine';
import QuestionCard from '@/modules/pipelines/components/QuestionCard';
import Section from '@/shared/components/Section';
import { CandidateQuestion, Paper } from '@science/contracts/literature/domain';

interface LiteratureViewProps{
    seeds: Paper[];
    found: Paper[];
    questions: CandidateQuestion[];
}

const LiteratureView = ({ seeds, found, questions }: LiteratureViewProps) => (
    <div className='min-h-0 flex-1 overflow-y-auto'>
        <div className='mx-auto flex w-full max-w-[60rem] flex-col gap-8 px-4 py-6 sm:px-6'>
            {questions.length === 0 ? null : (
                <section className='flex flex-col gap-2.5'>
                    <div className='flex flex-col gap-0.5'>
                        <h2 className='text-[13px] font-medium'>Candidate questions</h2>
                        <p className='text-[12.5px] text-muted'>The novelty agent searched the literature and the web for each one before the fleet committed to it.</p>
                    </div>
                    <ul className='flex flex-col gap-2'>
                        {questions.map((question) => <QuestionCard key={question.id} question={question} />)}
                    </ul>
                </section>
            )}
            {found.length === 0 ? null : (
                <Section title='Found by the fleet' note='The closest prior work, and the papers that already answer a nearby question.'>
                    <ul>{found.map((paper) => <PaperLine key={paper.id} paper={paper} />)}</ul>
                </Section>
            )}
            <Section title='Seed papers' note='The papers you gave to describe the area.'>
                <ul>{seeds.map((paper) => <PaperLine key={paper.id} paper={paper} />)}</ul>
            </Section>
        </div>
    </div>
);

export default LiteratureView;
