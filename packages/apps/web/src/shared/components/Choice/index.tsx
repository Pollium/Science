import { Check } from 'lucide-react';

interface ChoiceProps{
    name: string;
    value: string;
    isChecked: boolean;
    onSelect: (value: string) => void;
    title: string;
    detail: string;
}

const Choice = ({ name, value, isChecked, onSelect, title, detail }: ChoiceProps) => (
    <label className={`flex cursor-pointer items-center gap-4 rounded-2xl p-4 transition-[background-color,box-shadow] motion-reduce:transition-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-foreground/30 ${isChecked ? 'bg-raised shadow-[0_0_0_2px_var(--foreground),0_10px_30px_-18px_rgba(0,0,0,0.35)]' : 'bg-foreground/[0.04] hover:bg-foreground/[0.06]'}`}>
        <input type='radio' name={name} value={value} checked={isChecked} onChange={() => onSelect(value)} className='sr-only' />
        <span className='flex min-w-0 flex-1 flex-col gap-1'>
            <span className='text-[15px] font-semibold tracking-[-0.01em] text-foreground'>{title}</span>
            <span className='text-[13.5px] leading-[1.5] text-muted'>{detail}</span>
        </span>
        <span className={`grid size-[22px] shrink-0 place-items-center rounded-full transition-colors ${isChecked ? 'bg-foreground text-panel' : 'shadow-[inset_0_0_0_1.5px_var(--faint)]'}`} aria-hidden='true'>
            {isChecked ? <Check className='size-3.5' strokeWidth={3} /> : null}
        </span>
    </label>
);

export default Choice;
