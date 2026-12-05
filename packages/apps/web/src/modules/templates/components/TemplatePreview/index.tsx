import Dialog from '@/shared/components/Dialog';
import DialogHead from '@/shared/components/DialogHead';
import Row from '@/shared/components/Row';
import { toastFailure } from '@/shared/utils/failure';
import { PaperTemplate } from '@science/contracts/templates/domain';
import { templateRoutes } from '@science/contracts/templates/routes';
import { toast } from '@heroui/react';
import { useMutation } from '@pollium/readable-react/query/useMutation';

interface TemplatePreviewProps{
    template: PaperTemplate | undefined;
    onClose: () => void;
}

const TemplatePreview = ({ template, onClose }: TemplatePreviewProps) => {
    const choose = useMutation(templateRoutes.makeDefault);

    const makeDefault = async (chosen: PaperTemplate) => {
        try{
            await choose.run({ path: { id: chosen.id } });
            toast(`${chosen.name} is now the default for new pipelines.`);
        }catch(cause: unknown){
            toastFailure(cause);
        }
    };

    return (
        <Dialog isOpen={template !== undefined} onClose={onClose} label={template?.name ?? 'Template'} width='max-w-[68rem]'>
            {template === undefined ? null : (
                <>
                    <DialogHead title={template.name} onClose={onClose} />
                    <div className='grid min-h-0 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_17rem]'>
                        <div className='grid grid-cols-2 gap-4 bg-band p-5'>
                            {template.previews.map((page, index) => (
                                <img key={page} src={page} alt={`Page ${index + 1} of the sample paper in ${template.name}`} className='w-full rounded-[2px] shadow-[0_1px_3px_rgba(0,0,0,0.12),0_10px_30px_rgba(0,0,0,0.1)]' />
                            ))}
                        </div>
                        <div className='flex flex-col gap-5 p-5'>
                            <p className='text-[13px] leading-[1.55] text-foreground/85'>{template.description}</p>
                            <div className='flex flex-col gap-0.5'>
                                <Row label='Venue'>{template.venue}</Row>
                                <Row label='Class'>{template.documentClass}</Row>
                                <Row label='Engine'>{template.engine}</Row>
                                <Row label='Layout'>{template.columns === 1 ? 'One column' : 'Two columns'}</Row>
                            </div>
                            <p className='text-[12px] leading-[1.5] text-faint'>These pages are the same sample paper built with the template inside a workspace, so what you see is what the writer will produce.</p>
                            <button type='button' disabled={template.isDefault || choose.loading} onClick={() => { void makeDefault(template); }} className='mt-auto h-8 rounded-md bg-foreground px-3 text-[12.5px] font-medium text-panel hover:opacity-90 disabled:bg-pressed disabled:text-muted'>
                                {template.isDefault ? 'The default for new pipelines' : 'Make it the default'}
                            </button>
                        </div>
                    </div>
                </>
            )}
        </Dialog>
    );
};

export default TemplatePreview;
