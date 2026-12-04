import { toast } from '@heroui/react';
import { ArrowUp } from 'lucide-react';
import { FormEvent, useState } from 'react';

interface ComposerProps{
    placeholder: string;
    recipient: string;
}

const Composer = ({ placeholder, recipient }: ComposerProps) => {
    const [text, setText] = useState('');

    const send = (event: FormEvent) => {
        event.preventDefault();
        if(text.trim() === '') return;
        toast(`Sent to ${recipient}. The answer arrives with the other messages.`);
        setText('');
    };

    return (
        <form onSubmit={send} className='flex items-end gap-2 rounded-lg border border-line bg-panel p-2 focus-within:border-foreground/30'>
            <label className='sr-only' htmlFor={`composer-${recipient}`}>{placeholder}</label>
            <textarea
                id={`composer-${recipient}`}
                value={text}
                onChange={(event) => setText(event.target.value)}
                rows={2}
                placeholder={placeholder}
                className='min-h-10 min-w-0 flex-1 resize-none bg-transparent px-1 text-[13px] leading-[1.5] text-foreground outline-none placeholder:text-faint'
            />
            <button type='submit' aria-label='Send' disabled={text.trim() === ''} className='grid size-7 shrink-0 place-items-center rounded-md bg-foreground text-panel transition-opacity disabled:opacity-30'>
                <ArrowUp className='size-4' aria-hidden='true' />
            </button>
        </form>
    );
};

export default Composer;
