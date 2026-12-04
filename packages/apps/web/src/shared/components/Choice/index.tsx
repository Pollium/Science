import { LucideIcon } from 'lucide-react';
import { ReactNode } from 'react';

interface ChoiceProps{
    name: string;
    value: string;
    isChecked: boolean;
    onSelect: (value: string) => void;
    icon?: LucideIcon;
    title: string;
    detail: string;
    aside?: ReactNode;
}

const Choice = ({ name, value, isChecked, onSelect, icon: Icon, title, detail, aside = null }: ChoiceProps) => (
    <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-foreground/20 ${isChecked ? 'border-foreground/40 bg-band' : 'border-line hover:bg-hover'}`}>
        <input type='radio' name={name} value={value} checked={isChecked} onChange={() => onSelect(value)} className='sr-only' />
        {Icon === undefined ? null : (
            <span className={`grid size-8 shrink-0 place-items-center rounded-md border ${isChecked ? 'border-foreground/30 text-foreground' : 'border-line text-muted'}`}>
                <Icon className='size-4' aria-hidden='true' />
            </span>
        )}
        <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
            <span className='text-[13px] font-medium text-foreground'>{title}</span>
            <span className='text-[12.5px] leading-[1.45] text-muted'>{detail}</span>
        </span>
        {aside}
        <span className={`mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border ${isChecked ? 'border-foreground' : 'border-faint'}`} aria-hidden='true'>
            {isChecked ? <span className='size-2 rounded-full bg-foreground' /> : null}
        </span>
    </label>
);

export default Choice;
