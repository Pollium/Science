import { ListBox, ListBoxItem, Select } from '@heroui/react';
import { ArrowUp, ChevronDown, Plus, X } from 'lucide-react';
import { FormEvent, KeyboardEvent, useEffect, useId, useRef, useState } from 'react';

export interface ComposerTurn{
    text: string;
    files: File[];
}

export interface ComposerChoice{
    label: string;
    value: string;
    options: string[];
    labelOf?: (option: string) => string;
    onChange: (option: string) => void;
}

interface ComposerProps{
    placeholder: string;
    choice?: ComposerChoice;
    isBusy?: boolean;
    isFocused?: boolean;
    canAttach?: boolean;
    onSend: (turn: ComposerTurn) => void;
}

const ROUND = 'flex size-9 shrink-0 items-center justify-center rounded-full transition-colors motion-reduce:transition-none';
const same = (option: string): string => option;

const Composer = ({ placeholder, choice, isBusy = false, isFocused = false, canAttach = true, onSend }: ComposerProps) => {
    const [text, setText] = useState('');
    const [files, setFiles] = useState<File[]>([]);
    const input = useRef<HTMLTextAreaElement>(null);
    const picker = useRef<HTMLInputElement>(null);
    const id = useId();
    const hasTurn = text.trim() !== '' || files.length > 0;
    const labelOf = choice?.labelOf ?? same;

    useEffect(() => {
        const node = input.current;
        if(node === null) return;
        node.style.height = 'auto';
        node.style.height = `${node.scrollHeight}px`;
    }, [text]);

    useEffect(() => {
        if(isFocused) input.current?.focus();
    }, [isFocused]);

    const send = (event?: FormEvent) => {
        event?.preventDefault();
        if(!hasTurn || isBusy) return;
        onSend({ text: text.trim(), files });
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
                        <li key={file.name} className='flex h-7 max-w-full items-center gap-1 rounded-full bg-foreground/[0.08] pe-1 ps-3 text-[12px] text-foreground'>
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
                className='max-h-[10rem] w-full resize-none bg-transparent px-2.5 py-1.5 text-[15px] leading-6 text-foreground placeholder:truncate placeholder:text-muted focus:outline-none'
            />
            <div className='flex items-center gap-1'>
                {canAttach ? (
                    <button type='button' aria-label='Attach files' onClick={() => picker.current?.click()} className={`${ROUND} text-muted hover:bg-foreground/10 hover:text-foreground`}>
                        <Plus className='size-5' aria-hidden='true' />
                    </button>
                ) : null}
                <div className='ms-auto flex min-w-0 items-center gap-1'>
                    {choice === undefined ? null : (
                        <Select aria-label={choice.label} value={choice.value} onChange={(key) => { const picked = choice.options.find((option) => option === key); if(picked !== undefined) choice.onChange(picked); }} className='min-w-0'>
                            <Select.Trigger className='flex h-9 min-w-0 items-center gap-1 rounded-full border-0 bg-transparent px-3 text-[13px] text-muted shadow-none transition-colors hover:bg-foreground/10 hover:text-foreground'>
                                <Select.Value className='truncate text-[13px]'>{labelOf(choice.value)}</Select.Value>
                                <ChevronDown className='size-3.5 shrink-0' aria-hidden='true' />
                            </Select.Trigger>
                            <Select.Popover placement='top end' className='min-w-[11rem] rounded-xl border border-line bg-raised'>
                                <ListBox className='max-h-72 overflow-y-auto p-1'>
                                    {choice.options.map((option) => <ListBoxItem key={option} id={option} textValue={labelOf(option)} className='rounded-lg text-[13px]'>{labelOf(option)}</ListBoxItem>)}
                                </ListBox>
                            </Select.Popover>
                        </Select>
                    )}
                    {hasTurn ? (
                        <button type='submit' aria-label='Send' disabled={isBusy} className={`${ROUND} bg-foreground text-panel hover:opacity-90 disabled:opacity-40`}>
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
