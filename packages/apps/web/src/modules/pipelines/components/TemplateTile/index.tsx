import { PaperTemplate } from '@science/contracts/templates/domain';
import { Check } from 'lucide-react';

interface TemplateTileProps{
    template: PaperTemplate;
    isChecked: boolean;
    onSelect: (id: string) => void;
}

const TemplateTile = ({ template, isChecked, onSelect }: TemplateTileProps) => (
    <label className={`relative flex cursor-pointer flex-col gap-3 rounded-2xl p-3 transition-[background-color,box-shadow] motion-reduce:transition-none has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-foreground/30 ${isChecked ? 'bg-raised shadow-[0_0_0_2px_var(--foreground),0_10px_30px_-18px_rgba(0,0,0,0.35)]' : 'bg-foreground/[0.04] hover:bg-foreground/[0.06]'}`}>
        <input type='radio' name='template' value={template.id} checked={isChecked} onChange={() => onSelect(template.id)} className='sr-only' />
        <span className='grid h-36 place-items-center rounded-xl bg-foreground/[0.03]'>
            <img src={template.previews[0]} alt='' className='h-28 w-auto rounded-[4px] shadow-[0_0_0_1px_var(--line),0_6px_16px_-8px_rgba(0,0,0,0.25)]' />
        </span>
        <span className='flex flex-col gap-0.5 px-1 pb-1'>
            <span className='truncate text-[14px] font-semibold tracking-[-0.01em] text-foreground'>{template.name}</span>
            <span className='truncate text-[12.5px] text-muted'>{template.venue} · {template.columns === 1 ? 'one column' : 'two columns'}</span>
        </span>
        <span className={`absolute right-5 top-5 grid size-[22px] place-items-center rounded-full transition-colors ${isChecked ? 'bg-foreground text-panel' : 'bg-raised/80 shadow-[inset_0_0_0_1.5px_var(--faint)]'}`} aria-hidden='true'>
            {isChecked ? <Check className='size-3.5' strokeWidth={3} /> : null}
        </span>
    </label>
);

export default TemplateTile;
