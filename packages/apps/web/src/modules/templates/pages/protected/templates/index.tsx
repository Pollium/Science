import Bar from '@/shared/components/Bar';
import Empty from '@/shared/components/Empty';
import TemplateCard from '@/modules/templates/components/TemplateCard';
import TemplatePreview from '@/modules/templates/components/TemplatePreview';
import { describeError } from '@pollium/readable-react/errors/copy';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { QueryState } from '@pollium/readable-react/states/QueryState';
import { templateRoutes } from '@science/contracts/templates/routes';
import { LayoutTemplate, Upload } from 'lucide-react';
import { useState } from 'react';

const TemplatesPage = () => {
    const [openId, setOpenId] = useState('');
    const templates = useQuery(templateRoutes.list);

    return (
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
                {templates.data === null ? null : <span className='text-[12.5px] text-faint'>{templates.data.length}</span>}
            </Bar>
            <div className='min-h-0 flex-1 overflow-y-auto'>
                <QueryState query={templates} failed={(error) => <Empty>{describeError(error)}</Empty>}>
                    {(catalogue) => (
                        <div className='grid gap-x-3 gap-y-5 p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-3 2xl:grid-cols-4'>
                            {catalogue.map((template) => <TemplateCard key={template.id} template={template} onOpen={() => setOpenId(template.id)} />)}
                        </div>
                    )}
                </QueryState>
            </div>
            <TemplatePreview template={templates.data?.find((template) => template.id === openId)} onClose={() => setOpenId('')} />
        </div>
    );
};

export default TemplatesPage;
