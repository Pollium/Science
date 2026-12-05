import { ChevronRight } from 'lucide-react';
import { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export interface ColumnRow{
    to: string;
    children: ReactNode;
    aside?: ReactNode;
}

interface LinkColumnProps{
    title: string;
    to?: string;
    rows: ColumnRow[];
    empty: string;
}

const LinkColumn = ({ title, to, rows, empty }: LinkColumnProps) => (
    <section aria-label={title} className='flex min-w-0 flex-col'>
        {to === undefined ? <h2 className='flex h-8 items-center text-[13px] font-medium text-muted'>{title}</h2> : (
            <Link to={to} className='flex h-8 w-fit items-center gap-1 text-[13px] font-medium text-muted transition-colors hover:text-foreground'>
                {title}
                <ChevronRight className='size-3.5' aria-hidden='true' />
            </Link>
        )}
        {rows.length === 0 ? <p className='py-4 text-[13px] text-faint'>{empty}</p> : (
            <ul>
                {rows.map((row) => (
                    <li key={row.to} className='border-b border-line last:border-b-0'>
                        <Link to={row.to} className='group flex h-14 items-center gap-3 text-[14px] text-foreground'>
                            <span className='min-w-0 flex-1 truncate font-medium group-hover:underline group-hover:decoration-line group-hover:underline-offset-4'>{row.children}</span>
                            {row.aside === undefined ? null : <span className='shrink-0 text-[12.5px]'>{row.aside}</span>}
                            <ChevronRight className='size-4 shrink-0 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-foreground motion-reduce:transition-none' aria-hidden='true' />
                        </Link>
                    </li>
                ))}
            </ul>
        )}
    </section>
);

export default LinkColumn;
