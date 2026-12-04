import { toast } from '@heroui/react';
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

interface CopyFieldProps{
    value: string;
    label: string;
}

const COPIED_MS = 1600;

const CopyField = ({ value, label }: CopyFieldProps) => {
    const [isCopied, setCopied] = useState(false);

    const copy = async () => {
        try{
            await navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), COPIED_MS);
        }catch{
            toast.danger('The browser did not let us copy. Select the text and copy it by hand.');
        }
    };

    return (
        <div className='flex items-start gap-2 rounded-lg border border-line bg-band p-3'>
            <code aria-label={label} className='min-w-0 flex-1 whitespace-pre-wrap break-all font-mono text-[12px] leading-5 text-foreground'>{value}</code>
            <button type='button' onClick={() => void copy()} aria-label={`Copy ${label}`} className='grid size-7 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-hover hover:text-foreground'>
                {isCopied ? <Check className='size-[15px]' aria-hidden='true' /> : <Copy className='size-[15px]' aria-hidden='true' />}
            </button>
        </div>
    );
};

export default CopyField;
