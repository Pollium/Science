import Bar from '@/shared/components/Bar';
import TemplateCard from '@/modules/templates/components/TemplateCard';
import { templates } from '@/mock/templates';
import { LayoutTemplate, Upload } from 'lucide-react';

const TemplatesPage = () => (
    <div className='flex min-h-0 flex-1 flex-col'>
        <Bar actions={(
            <label className='flex h-7 cursor-pointer items-center gap-1.5 rounded-md border border-line px-2.5 text-[12.5px] hover:bg-hover'>
                <Upload className='size-[15px]' aria-hidden='true' />
                Upload a template
                <input type='file' accept='.zip' className='sr-only' />
            </label>
        )}>
            <LayoutTemplate className='size-4 text-muted' aria-hidden='true' />
            <h1 className='text-[13px] font-medium'>Templates</h1>
            <span className='text-[12.5px] text-faint'>{templates.length}</span>
        </Bar>
        <div className='min-h-0 flex-1 overflow-y-auto'>
            <p className='max-w-[48rem] px-4 pt-6 text-[13px] leading-[1.55] text-muted sm:px-6'>The writer starts every new paper from a template and keeps to its page limit, its section order and its reference style. A template is a folder with the class files and a main.tex, and the one you upload becomes available to every pipeline.</p>
            <div className='grid gap-4 px-4 py-6 sm:grid-cols-2 sm:px-6 lg:grid-cols-3 2xl:grid-cols-4'>
                {templates.map((template) => <TemplateCard key={template.id} template={template} />)}
            </div>
        </div>
    </div>
);

export default TemplatesPage;
