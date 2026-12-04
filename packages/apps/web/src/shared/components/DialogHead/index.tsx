import Tool from '@/shared/components/Tool';
import { X } from 'lucide-react';

interface DialogHeadProps{
    title: string;
    onClose: () => void;
}

const DialogHead = ({ title, onClose }: DialogHeadProps) => (
    <div className='flex h-12 shrink-0 items-center gap-2 border-b border-line pe-2 ps-4'>
        <span className='text-[13.5px] font-medium text-foreground'>{title}</span>
        <span className='ms-auto'>
            <Tool icon={X} hint='Close' onPress={onClose} />
        </span>
    </div>
);

export default DialogHead;
