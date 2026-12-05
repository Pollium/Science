import Dialog from '@/shared/components/Dialog';
import DialogHead from '@/shared/components/DialogHead';
import { gatewayCopy } from '@/modules/gateways/utils/copy';
import { gatewayRoutes } from '@science/contracts/gateways/routes';
import { toast } from '@heroui/react';
import { FieldBinding, useForm } from '@pollium/readable-react/forms/useForm';
import { ChangeEvent } from 'react';

interface AddGatewayDialogProps{
    isOpen: boolean;
    onClose: () => void;
}

const FIELD = 'h-9 rounded-md border border-line bg-panel px-3 text-[13px] text-foreground outline-none placeholder:text-faint focus:border-foreground/30';

const inputOf = ({ name, value, onChange, onBlur }: FieldBinding<string>) => ({
    name,
    value,
    onBlur,
    onChange: (event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)
});

const AddGatewayDialog = ({ isOpen, onClose }: AddGatewayDialogProps) => {
    const form = useForm(gatewayRoutes.create, {
        initial: { name: '', baseUrl: '', key: '' },
        copy: gatewayCopy,
        invalidates: [gatewayRoutes.roleModels],
        onDone: (gateway) => {
            toast(`${gateway.name} answered and is ready for the fleet.`);
            close();
        }
    });

    const close = () => {
        form.reset();
        onClose();
    };

    return (
        <Dialog isOpen={isOpen} onClose={close} label='Add a gateway' width='max-w-[30rem]'>
            <DialogHead title='Add a gateway' onClose={close} />
            <form onSubmit={(event) => form.handleSubmit(event)} className='flex flex-col gap-4 px-4 py-5'>
                <p className='text-[12.5px] leading-[1.5] text-muted'>Any gateway that speaks the OpenAI chat protocol works for thinking. Search needs a Brave-compatible endpoint, like the one Sentinel exposes.</p>
                <label className='flex flex-col gap-1.5 text-[12.5px] text-muted'>Name<input required placeholder='Lab gateway' className={FIELD} {...inputOf(form.field('name'))} /></label>
                <label className='flex flex-col gap-1.5 text-[12.5px] text-muted'>Base URL<input required type='url' placeholder='https://gateway.example.org' className={FIELD} {...inputOf(form.field('baseUrl'))} /></label>
                <label className='flex flex-col gap-1.5 text-[12.5px] text-muted'>API key<input required type='password' autoComplete='off' className={FIELD} {...inputOf(form.field('key'))} /></label>
                {form.submitError === null ? null : <p role='alert' className='text-[12.5px] leading-[1.5] text-stop'>{form.submitError}</p>}
                <div className='flex justify-end gap-2 pt-1'>
                    <button type='button' onClick={close} className='h-8 rounded-md px-3 text-[12.5px] text-muted hover:bg-hover'>Cancel</button>
                    <button type='submit' disabled={form.submitting} className='h-8 rounded-md bg-foreground px-3 text-[12.5px] font-medium text-panel hover:opacity-90 disabled:opacity-60'>{form.submitting ? 'Testing…' : 'Add and test'}</button>
                </div>
            </form>
        </Dialog>
    );
};

export default AddGatewayDialog;
