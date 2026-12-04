import PageThumb from '@/modules/templates/components/PageThumb';
import { PaperTemplate } from '@science/contracts/templates/domain';

const TemplateCard = ({ template }: { template: PaperTemplate }) => (
    <article className='flex flex-col gap-3 rounded-lg border border-line p-3'>
        <div className='rounded-md bg-band p-4'>
            <PageThumb columns={template.columns} />
        </div>
        <div className='flex flex-col gap-1 px-1 pb-1'>
            <span className='flex items-center gap-2 text-[13px] font-medium'>
                {template.name}
                {template.isDefault ? <span className='rounded-full border border-line px-1.5 text-[11px] font-normal text-muted'>Default</span> : null}
            </span>
            <span className='font-mono text-[11.5px] text-faint'>{template.documentClass} · {template.engine}</span>
            <p className='pt-1 text-[12.5px] leading-[1.5] text-muted'>{template.description}</p>
        </div>
    </article>
);

export default TemplateCard;
