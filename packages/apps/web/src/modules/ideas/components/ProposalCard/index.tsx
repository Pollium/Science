import { KIND_LABEL } from '@/modules/pipelines/utils/labels';
import { Idea, PipelineDraft } from '@science/contracts/ideas/domain';
import { Link } from 'react-router-dom';

interface ProposalCardProps{
    idea: Idea;
    draft: PipelineDraft;
}

const countOf = (value: number, one: string, many: string): string => `${value} ${value === 1 ? one : many}`;

const ProposalCard = ({ idea, draft }: ProposalCardProps) => {
    const files = idea.turns.flatMap((turn) => turn.files).length;
    const sources = idea.turns.flatMap((turn) => turn.search?.sources ?? []).length;
    const carried = [countOf(idea.turns.length, 'message', 'messages'), files === 0 ? '' : countOf(files, 'file', 'files'), sources === 0 ? '' : countOf(sources, 'source', 'sources')].filter((part) => part !== '');

    return (
        <section aria-label='Proposed pipeline' className='flex flex-col gap-3 rounded-2xl border border-foreground/10 p-4'>
            <div className='flex min-w-0 flex-col gap-1'>
                <span className='text-[12px] text-muted'>{KIND_LABEL[draft.kind]} · {draft.area}</span>
                <h3 className='text-[15px] font-semibold leading-snug text-foreground'>{draft.title}</h3>
                <p className='text-[13.5px] leading-[1.55] text-foreground/80'>{draft.question}</p>
            </div>
            <div className='flex flex-wrap items-center gap-x-3 gap-y-2'>
                <span className='text-[12.5px] text-muted'>{carried.join(', ')} go to the fleet{draft.seeds.length === 0 ? '' : `, with ${countOf(draft.seeds.length, 'seed paper', 'seed papers')}`}</span>
                <Link to={`/pipelines/new?idea=${idea.id}`} className='ms-auto flex h-8 items-center rounded-full bg-foreground px-3.5 text-[12.5px] font-medium text-panel transition-opacity hover:opacity-90'>Start pipeline</Link>
            </div>
        </section>
    );
};

export default ProposalCard;
