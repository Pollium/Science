import { ReactNode } from 'react';

interface FormBlockProps{
    step: number;
    title: string;
    note: string;
    children: ReactNode;
}

const FormBlock = ({ step, title, note, children }: FormBlockProps) => (
    <fieldset className='grid gap-4 border-b border-line py-7 last:border-b-0 md:grid-cols-[15rem_minmax(0,1fr)] md:gap-10'>
        <legend className='contents'>
            <span className='flex flex-col gap-1'>
                <span className='text-[12px] text-faint tabular-nums'>{String(step).padStart(2, '0')}</span>
                <span className='text-[14px] font-medium text-foreground'>{title}</span>
                <span className='text-[12.5px] leading-[1.5] text-muted'>{note}</span>
            </span>
        </legend>
        <div className='flex min-w-0 flex-col gap-2'>{children}</div>
    </fieldset>
);

export default FormBlock;
