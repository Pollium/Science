import { ListBox, ListBoxItem, Select, toast } from '@heroui/react';
import { ArrowUp, ChevronDown, Plus, X } from 'lucide-react';
import { FormEvent, KeyboardEvent, useEffect, useId, useRef, useState } from 'react';

interface ComposerProps{
    placeholder: string;
    recipient: string;
    recipients?: string[];
}

const NO_RECIPIENTS: string[] = [];

const ROUND = 'flex size-9 shrink-0 items-center justify-center rounded-full transition-colors motion-reduce:transition-none';

const Composer = ({ placeholder, recipient, recipients = NO_RECIPIENTS }: ComposerProps) => {
    const [text, setText] = useState('');
    const [files, setFiles] = useState<File[]>([]);
    const [to, setTo] = useState(recipient);
    const input = useRef<HTMLTextAreaElement>(null);
    const picker = useRef<HTMLInputElement>(null);
    const id = useId();
    const hasTurn = text.trim() !== '' || files.length > 0;

    useEffect(() => {
        const node = input.current;
        if(node === null) return;
        node.style.height = 'auto';
        node.style.height = `${node.scrollHeight}px`;
    }, [text]);

    const send = (event?: FormEvent) => {
        event?.preventDefault();
        if(!hasTurn) return;
        toast(files.length === 0 ? `Sent to ${to}.` : `Sent to ${to} with ${files.length === 1 ? files[0].name : `${files.length} files`}.`);
        setText('');
        setFiles([]);
        input.current?.focus();
    };

    const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if(event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
        event.preventDefault();
        send();
    };

    return (
        <form onSubmit={send} className='flex flex-col gap-1 rounded-[1.625rem] bg-foreground/[0.06] p-2'>
            {files.length === 0 ? null : (
                <ul className='flex flex-wrap gap-1.5 px-1 pt-1'>
                    {files.map((file) => (
                        <li key={file.name} className='flex h-7 max-w-full items-center gap-1 rounded-full bg-foreground/[0.08] ps-3 pe-1 text-[12px] text-foreground'>
                            <span className='truncate'>{file.name}</span>
                            <button type='button' aria-label={`Remove ${file.name}`} onClick={() => setFiles(files.filter((entry) => entry !== file))} className='grid size-5 shrink-0 place-items-center rounded-full text-muted hover:bg-foreground/10 hover:text-foreground'>
                                <X className='size-3' aria-hidden='true' />
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <label className='sr-only' htmlFor={id}>{placeholder}</label>
            <textarea
                ref={input}
                id={id}
                rows={1}
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={keyDown}
                placeholder={placeholder}
                enterKeyHint='send'
                className='max-h-[7.5rem] w-full resize-none bg-transparent px-2.5 py-1.5 text-[14px] leading-6 text-foreground placeholder:truncate placeholder:text-muted focus:outline-none'
            />
            <div className='flex items-center gap-1'>
                <button type='button' aria-label='Attach files' onClick={() => picker.current?.click()} className={`${ROUND} text-muted hover:bg-foreground/10 hover:text-foreground`}>
                    <Plus className='size-5' aria-hidden='true' />
                </button>
                <div className='ms-auto flex min-w-0 items-center gap-1'>
                    {recipients.length === 0 ? null : (
                        <Select aria-label='Send to' value={to} onChange={(key) => setTo(recipients.find((name) => name === key) ?? to)} className='min-w-0'>
                            <Select.Trigger className='flex h-9 min-w-0 items-center gap-1 rounded-full border-0 bg-transparent px-3 text-[13px] text-muted shadow-none transition-colors hover:bg-foreground/10 hover:text-foreground'>
                                <Select.Value className='truncate text-[13px]' />
                                <ChevronDown className='size-3.5 shrink-0' aria-hidden='true' />
                            </Select.Trigger>
                            <Select.Popover placement='top end' className='min-w-[11rem] rounded-xl border border-line bg-raised'>
                                <ListBox className='max-h-72 overflow-y-auto p-1'>
                                    {recipients.map((name) => <ListBoxItem key={name} id={name} textValue={name} className='rounded-lg text-[13px]'>{name}</ListBoxItem>)}
                                </ListBox>
                            </Select.Popover>
                        </Select>
                    )}
                    {hasTurn ? (
                        <button type='submit' aria-label={`Send to ${to}`} className={`${ROUND} bg-foreground text-panel hover:opacity-90`}>
                            <ArrowUp className='size-[18px]' aria-hidden='true' />
                        </button>
                    ) : null}
                </div>
            </div>
            <input
                ref={picker}
                type='file'
                multiple
                hidden
                aria-hidden='true'
                tabIndex={-1}
                onChange={(event) => {
                    setFiles([...files, ...Array.from(event.target.files ?? [])]);
                    event.target.value = '';
                }}
            />
        </form>
    );
};

export default Composer;
