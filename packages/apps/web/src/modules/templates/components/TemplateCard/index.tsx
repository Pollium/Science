import { PaperTemplate } from '@science/contracts/templates/domain';

interface TemplateCardProps{
    template: PaperTemplate;
    onOpen: () => void;
}

const TemplateCard = ({ template, onOpen }: TemplateCardProps) => (
    <button type='button' onClick={onOpen} className='group flex flex-col gap-3 rounded-xl p-2 text-left transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-foreground/30'>
        <span className='relative block aspect-[4/3] overflow-hidden rounded-lg bg-band'>
            <img src={template.previews[1]} alt='' className='absolute left-[34%] top-[14%] w-[46%] rounded-[2px] shadow-[0_1px_3px_rgba(0,0,0,0.12),0_8px_24px_rgba(0,0,0,0.08)] transition-transform duration-300 ease-[var(--ease-emphasized)] motion-safe:group-hover:translate-x-1.5' />
            <img src={template.previews[0]} alt='' className='absolute left-[18%] top-[8%] w-[46%] rounded-[2px] shadow-[0_1px_3px_rgba(0,0,0,0.14),0_12px_32px_rgba(0,0,0,0.12)] transition-transform duration-300 ease-[var(--ease-emphasized)] motion-safe:group-hover:-translate-y-1' />
        </span>
        <span className='flex flex-col gap-0.5 px-1 pb-1'>
            <span className='flex items-baseline gap-2 text-[13px] font-medium text-foreground'>
                {template.name}
                {template.isDefault ? <span className='text-[12px] font-normal text-live'>Default</span> : null}
            </span>
            <span className='text-[12px] text-muted'>{template.venue} · {template.columns === 1 ? 'one column' : 'two columns'}</span>
        </span>
    </button>
);

export default TemplateCard;
