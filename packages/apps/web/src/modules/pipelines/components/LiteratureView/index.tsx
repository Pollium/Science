import PaperLine from '@/modules/pipelines/components/PaperLine';
import QuestionCard from '@/modules/pipelines/components/QuestionCard';
import QuestionRow from '@/modules/pipelines/components/QuestionRow';
import Section from '@/shared/components/Section';
import { CandidateQuestion, Paper } from '@science/contracts/literature/domain';

interface LiteratureViewProps{
    seeds: Paper[];
    found: Paper[];
    questions: CandidateQuestion[];
}

const LiteratureView = ({ seeds, found, questions }: LiteratureViewProps) => {
    const chosen = questions.find((question) => question.isChosen);
    const others = questions.filter((question) => !question.isChosen);

    return (
        <div className='min-h-0 flex-1 overflow-y-auto'>
            <div className='mx-auto flex w-full max-w-[48rem] flex-col gap-10 px-4 py-8 sm:px-6'>
                {chosen === undefined ? null : <QuestionCard question={chosen} />}
                {others.length === 0 ? null : (
                    <Section title={chosen === undefined ? 'Candidate questions' : 'Also considered'}>
                        <ul>{others.map((question) => <QuestionRow key={question.id} question={question} />)}</ul>
                    </Section>
                )}
                {found.length === 0 ? null : (
                    <Section title='Closest prior work'>
                        <ul>{found.map((paper) => <PaperLine key={paper.id} paper={paper} />)}</ul>
                    </Section>
                )}
                <Section title='Your seed papers'>
                    <ul>{seeds.map((paper) => <PaperLine key={paper.id} paper={paper} />)}</ul>
                </Section>
            </div>
        </div>
    );
};

export default LiteratureView;
