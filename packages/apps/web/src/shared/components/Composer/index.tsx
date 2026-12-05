import CommandPicker from '@/shared/components/CommandPicker';
import IntentToken from '@/shared/components/IntentToken';
import { useCommandPicker } from '@/shared/hooks/use-command-picker';
import { CommandCopy, ComposerIntent, parseTurn } from '@/shared/utils/commands';
import { Dropdown, ListBox, ListBoxItem, Select } from '@heroui/react';
import { ArrowUp, ChevronDown, Paperclip, Plus, X } from 'lucide-react';
import { FormEvent, KeyboardEvent, useEffect, useId, useRef, useState } from 'react';

export interface ComposerTurn{
    text: string;
    files: File[];
    intent: string | null;
}

export interface ComposerChoice{
    label: string;
    value: string;
    options: string[];
    labelOf?: (option: string) => string;
    command?: CommandCopy;
    onChange: (option: string) => void;
}

interface ComposerProps{
    placeholder: string;
    choice?: ComposerChoice;
    intents?: readonly ComposerIntent[];
    isBusy?: boolean;
    isFocused?: boolean;
    onSend: (turn: ComposerTurn) => void | Promise<boolean>;
}

const ROUND = 'flex size-9 shrink-0 items-center justify-center rounded-full transition-colors motion-reduce:transition-none';
const ADD_FILES = 'add-files';
const NO_INTENTS: readonly ComposerIntent[] = [];
const same = (option: string): string => option;

const Composer = ({ placeholder, choice, intents = NO_INTENTS, isBusy = false, isFocused = false, onSend }: ComposerProps) => {
    const [text, setText] = useState('');
    const [files, setFiles] = useState<File[]>([]);
    const [intentKey, setIntentKey] = useState<string | null>(null);
    const input = useRef<HTMLTextAreaElement>(null);
    const picker = useRef<HTMLInputElement>(null);
    const id = useId();
    const listId = `${id}-commands`;
    const labelOf = choice?.labelOf ?? same;
    const commands = useCommandPicker({
        value: text,
        intents,
        choice: choice === undefined ? null : { value: choice.value, options: choice.options, labelOf, command: choice.command, onChange: choice.onChange },
        onValue: setText,
        onIntent: setIntentKey
    });
    const turn = parseTurn(text, intents);
    const intent = intents.find((entry) => entry.key === intentKey);
    const hasTurn = turn.text !== '' || files.length > 0;
    const canSend = hasTurn && !isBusy && !commands.isChoosing;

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
        if(!canSend) return;
        const typed = { text, files, intentKey };
        const sent = onSend({ text: turn.text, files, intent: intentKey ?? turn.intent });
        setText('');
        setFiles([]);
        setIntentKey(null);
        input.current?.focus();
        if(sent instanceof Promise) void sent.then((isSent) => {
            if(isSent) return;
            setText((current) => current === '' ? typed.text : current);
            setFiles((current) => current.length === 0 ? typed.files : current);
            setIntentKey((current) => current ?? typed.intentKey);
        });
    };

    const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if(commands.keyDown(event)) return;
        if(event.key === 'Backspace' && text === '' && intentKey !== null){
            setIntentKey(null);

            return;
        }
        if(event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
        event.preventDefault();
        send();
    };

    const choose = (key: string | number) => {
        if(key === ADD_FILES){
            picker.current?.click();

            return;
        }
        const picked = intents.find((entry) => entry.key === key);
        if(picked === undefined) return;
        setIntentKey(picked.key);
        input.current?.focus();
    };

    const plus = intents.length === 0 ? (
        <button type='button' aria-label='Attach files' onClick={() => picker.current?.click()} className={`${ROUND} text-muted hover:bg-foreground/10 hover:text-foreground`}>
            <Plus className='size-5' aria-hidden='true' />
        </button>
    ) : (
        <Dropdown>
            <Dropdown.Trigger aria-label='Add' className={`${ROUND} text-muted outline-none hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/30`}>
                <Plus className='size-5' aria-hidden='true' />
            </Dropdown.Trigger>
            <Dropdown.Popover placement='top start' className='min-w-[15rem] rounded-xl border border-line bg-raised'>
                <Dropdown.Menu aria-label='Add' onAction={choose} className='p-1'>
                    <Dropdown.Section aria-label='Files'>
                        <Dropdown.Item id={ADD_FILES} textValue='Add files' className='gap-2.5 rounded-lg text-[13px]'>
                            <Paperclip className='size-4 shrink-0 text-muted' aria-hidden='true' />
                            Add files
                        </Dropdown.Item>
                    </Dropdown.Section>
                    <Dropdown.Section aria-label='Start' className='mt-1 border-t border-line pt-1'>
                        {intents.map((entry) => (
                            <Dropdown.Item key={entry.key} id={entry.key} textValue={entry.label} className='gap-2.5 rounded-lg text-[13px]'>
                                <entry.icon className='size-4 shrink-0 text-muted' aria-hidden='true' />
                                {entry.label}
                            </Dropdown.Item>
                        ))}
                    </Dropdown.Section>
                </Dropdown.Menu>
            </Dropdown.Popover>
        </Dropdown>
    );

    return (
        <form onSubmit={send} className='relative flex flex-col gap-1 rounded-[1.625rem] bg-foreground/[0.06] p-2'>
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
                onBlur={() => {
                    if(commands.isOpen) commands.dismiss();
                }}
                placeholder={intent?.prompt ?? placeholder}
                role={commands.hasCommands ? 'combobox' : undefined}
                aria-expanded={commands.hasCommands ? commands.isOpen : undefined}
                aria-controls={commands.hasCommands ? listId : undefined}
                aria-activedescendant={commands.isOpen ? `${listId}-${commands.commands[commands.highlighted]?.key ?? ''}` : undefined}
                enterKeyHint='send'
                className='max-h-[10rem] w-full resize-none bg-transparent px-2.5 py-1.5 text-[15px] leading-6 text-foreground placeholder:truncate placeholder:text-muted focus:outline-none'
            />
            <div className='flex min-w-0 items-center gap-1'>
                {plus}
                {intent === undefined ? null : <IntentToken intent={intent} onRemove={() => { setIntentKey(null); input.current?.focus(); }} />}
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
                        <button type='submit' aria-label='Send' disabled={!canSend} className={`${ROUND} bg-foreground text-panel hover:opacity-90 disabled:opacity-40`}>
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
            {commands.isOpen ? (
                <CommandPicker
                    id={listId}
                    label={commands.isChoosing ? (choice?.label ?? 'Options') : 'Commands'}
                    commands={commands.commands}
                    highlighted={commands.highlighted}
                    onHighlight={commands.onHighlight}
                    onSelect={(key) => {
                        commands.select(key);
                        input.current?.focus();
                    }}
                />
            ) : null}
        </form>
    );
};

export default Composer;
