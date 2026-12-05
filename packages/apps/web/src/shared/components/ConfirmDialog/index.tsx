import Dialog from '@/shared/components/Dialog';

interface ConfirmDialogProps{
    isOpen: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    onCancel: () => void;
    onConfirm: () => void;
}

const PILL = 'flex h-8 items-center rounded-full px-3.5 text-[13px] transition-colors motion-reduce:transition-none';

const ConfirmDialog = ({ isOpen, title, description, confirmLabel, onCancel, onConfirm }: ConfirmDialogProps) => (
    <Dialog isOpen={isOpen} onClose={onCancel} label={title} width='max-w-[25rem]'>
        <div className='flex flex-col gap-4 p-5'>
            <div className='flex flex-col gap-1.5'>
                <h2 className='break-words text-[15px] font-semibold leading-snug tracking-[-0.01em] text-foreground'>{title}</h2>
                <p className='text-[13.5px] leading-[1.5] text-muted'>{description}</p>
            </div>
            <div className='flex justify-end gap-2'>
                <button type='button' autoFocus onClick={onCancel} className={`${PILL} bg-foreground/[0.06] text-foreground hover:bg-foreground/10`}>Cancel</button>
                <button type='button' onClick={onConfirm} className={`${PILL} bg-stop font-medium text-white hover:opacity-90`}>{confirmLabel}</button>
            </div>
        </div>
    </Dialog>
);

export default ConfirmDialog;
