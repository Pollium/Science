interface PageThumbProps{
    columns: 1 | 2;
}

const LINES = 9;

const Column = () => (
    <span className='flex flex-1 flex-col gap-[3px]'>
        {Array.from({ length: LINES }, (_, index) => <span key={index} className={`h-[2px] rounded-full bg-ink/15 ${index === LINES - 1 ? 'w-2/3' : ''}`} />)}
    </span>
);

const PageThumb = ({ columns }: PageThumbProps) => (
    <span className='flex aspect-[1/1.3] w-full flex-col gap-2 rounded-sm bg-paper px-4 py-4 shadow-[0_1px_2px_rgba(0,0,0,0.08)]' aria-hidden='true'>
        <span className='mx-auto h-[4px] w-3/4 rounded-full bg-ink/50' />
        <span className='mx-auto h-[2px] w-1/2 rounded-full bg-ink/20' />
        <span className='mx-auto mt-1 flex w-4/5 flex-col gap-[3px]'>
            <span className='h-[2px] rounded-full bg-ink/15' />
            <span className='h-[2px] rounded-full bg-ink/15' />
            <span className='h-[2px] w-3/4 rounded-full bg-ink/15' />
        </span>
        <span className='mt-1 flex flex-1 gap-2'>
            <Column />
            {columns === 2 ? <Column /> : null}
        </span>
    </span>
);

export default PageThumb;
