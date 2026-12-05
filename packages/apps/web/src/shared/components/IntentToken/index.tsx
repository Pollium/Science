import { ComposerIntent } from '@/shared/utils/commands';
import { X } from 'lucide-react';

interface IntentTokenProps{
    intent: ComposerIntent;
    onRemove: () => void;
}

const IntentToken = ({ intent, onRemove }: IntentTokenProps) => {
    const Icon = intent.icon;

    return (
        <span className='flex h-7 min-w-0 shrink items-center gap-1.5 rounded-full bg-foreground/[0.08] pe-1 ps-2.5 text-[13px] text-foreground'>
            <Icon className='size-3.5 shrink-0' aria-hidden='true' />
            <span className='truncate'>{intent.name}</span>
            <button type='button' aria-label={`Remove ${intent.name}`} onClick={onRemove} className='grid size-5 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-foreground/10 hover:text-foreground motion-reduce:transition-none'>
                <X className='size-3' aria-hidden='true' />
            </button>
        </span>
    );
};

export default IntentToken;
