import { ReactNode } from 'react';

interface SectionProps{
    title: string;
    note?: string;
    aside?: ReactNode;
    children: ReactNode;
}

const Section = ({ title, note = '', aside = null, children }: SectionProps) => (
    <section className='flex flex-col gap-2.5'>
        <div className='flex items-end gap-3'>
            <div className='flex min-w-0 flex-col gap-0.5'>
                <h2 className='text-[13px] font-medium text-foreground'>{title}</h2>
                {note === '' ? null : <p className='text-[12.5px] text-muted'>{note}</p>}
            </div>
            <div className='ms-auto shrink-0'>{aside}</div>
        </div>
        <div className='overflow-hidden rounded-lg border border-line bg-panel'>{children}</div>
    </section>
);

export default Section;
