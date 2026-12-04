const PipelineSwatch = ({ color, title }: { color: string; title: string }) => (
    <span className='grid size-4 shrink-0 place-items-center'>
        <span className='size-2 rounded-[3px]' style={{ backgroundColor: color }} aria-hidden='true' />
        <span className='sr-only'>{title}</span>
    </span>
);

export default PipelineSwatch;
