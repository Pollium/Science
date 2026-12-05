import { Paper } from '@science/contracts/literature/domain';
import { ArrowUpRight } from 'lucide-react';

const ARXIV = 'arXiv:';
const WEB = /^https?:\/\//;

const linkOf = (identifier: string): string => {
    if(WEB.test(identifier)) return identifier;

    return identifier.startsWith(ARXIV) ? `https://arxiv.org/abs/${identifier.slice(ARXIV.length)}` : `https://doi.org/${identifier}`;
};

const PaperLine = ({ paper }: { paper: Paper }) => (
    <li className='flex gap-3 border-b border-line px-4 py-3 last:border-b-0'>
        <span className='w-9 shrink-0 pt-0.5 text-[12px] text-faint tabular-nums'>{paper.year}</span>
        <div className='flex min-w-0 flex-1 flex-col gap-1'>
            <a href={linkOf(paper.identifier)} target='_blank' rel='noreferrer' className='group flex items-start gap-1 text-[13px] leading-[1.4] text-foreground hover:underline'>
                {paper.title === '' ? paper.identifier : paper.title}
                <ArrowUpRight className='mt-0.5 size-3 shrink-0 text-faint group-hover:text-foreground' aria-hidden='true' />
            </a>
            {paper.authors === '' ? null : <span className='text-[12px] text-muted'>{paper.authors} · {paper.venue}</span>}
            {paper.note === '' ? null : <p className='text-[12.5px] leading-[1.5] text-foreground/75'>{paper.note}</p>}
        </div>
    </li>
);

export default PaperLine;
