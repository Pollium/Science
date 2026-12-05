import { ChatSearch } from '@science/contracts/chats/domain';
import { ChevronRight } from 'lucide-react';

const hostOf = (url: string): string => {
    try{
        return new URL(url).hostname.replace(/^www\./, '');
    }catch{
        return url;
    }
};

const SearchTrace = ({ search }: { search: ChatSearch }) => (
    <details className='group'>
        <summary className='flex w-fit cursor-pointer list-none items-center gap-1 text-[13px] text-muted transition-colors hover:text-foreground'>
            <span>Read {search.sources.length} {search.sources.length === 1 ? 'source' : 'sources'} on {search.query}</span>
            <ChevronRight className='size-3.5 shrink-0 transition-transform group-open:rotate-90' aria-hidden='true' />
        </summary>
        <ol className='mt-2 flex flex-col gap-1.5 border-s border-line ps-3'>
            {search.sources.map((source) => (
                <li key={source.url} className='flex min-w-0 items-baseline gap-2 text-[13px]'>
                    <a href={source.url} target='_blank' rel='noreferrer' className='truncate text-foreground/85 hover:underline'>{source.title}</a>
                    <span className='shrink-0 text-[12px] text-faint'>{hostOf(source.url)}</span>
                </li>
            ))}
        </ol>
    </details>
);

export default SearchTrace;
