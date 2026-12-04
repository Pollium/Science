import Dialog from '@/shared/components/Dialog';
import DialogHead from '@/shared/components/DialogHead';
import { toast } from '@heroui/react';
import { FormEvent } from 'react';

interface AddGatewayDialogProps{
    isOpen: boolean;
    onClose: () => void;
}

const FIELD = 'h-9 rounded-md border border-line bg-panel px-3 text-[13px] text-foreground outline-none placeholder:text-faint focus:border-foreground/30';

const AddGatewayDialog = ({ isOpen, onClose }: AddGatewayDialogProps) => {
    const save = (event: FormEvent) => {
        event.preventDefault();
        toast('In this mockup the gateway is not saved.');
        onClose();
    };

    return (
        <Dialog isOpen={isOpen} onClose={onClose} label='Add a gateway' width='max-w-[30rem]'>
            <DialogHead title='Add a gateway' onClose={onClose} />
            <form onSubmit={save} className='flex flex-col gap-4 px-4 py-5'>
                <p className='text-[12.5px] leading-[1.5] text-muted'>Any gateway that speaks the OpenAI chat protocol works for thinking. Search needs a Brave-compatible endpoint, like the one Sentinel exposes.</p>
                <label className='flex flex-col gap-1.5 text-[12.5px] text-muted'>Name<input required placeholder='Lab gateway' className={FIELD} /></label>
                <label className='flex flex-col gap-1.5 text-[12.5px] text-muted'>Base URL<input required type='url' placeholder='https://gateway.example.org' className={`${FIELD} font-mono text-[12.5px]`} /></label>
                <label className='flex flex-col gap-1.5 text-[12.5px] text-muted'>API key<input required type='password' autoComplete='off' className={`${FIELD} font-mono`} /></label>
                <div className='flex justify-end gap-2 pt-1'>
                    <button type='button' onClick={onClose} className='h-8 rounded-md px-3 text-[12.5px] text-muted hover:bg-hover'>Cancel</button>
                    <button type='submit' className='h-8 rounded-md bg-foreground px-3 text-[12.5px] font-medium text-panel hover:opacity-90'>Add and test</button>
                </div>
            </form>
        </Dialog>
    );
};

export default AddGatewayDialog;
