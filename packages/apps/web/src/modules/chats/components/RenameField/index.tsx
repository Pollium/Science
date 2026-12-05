import { KeyboardEvent, useEffect, useRef, useState } from 'react';

interface RenameFieldProps{
    value: string;
    onCommit: (title: string) => void;
    onCancel: () => void;
}

const MAX_TITLE = 120;

const RenameField = ({ value, onCommit, onCancel }: RenameFieldProps) => {
    const [text, setText] = useState(value);
    const field = useRef<HTMLInputElement>(null);
    const isDone = useRef(false);
    const hasFocus = useRef(false);

    useEffect(() => {
        let frame = requestAnimationFrame(() => {
            frame = requestAnimationFrame(() => {
                field.current?.focus();
                field.current?.select();
            });
        });

        return () => cancelAnimationFrame(frame);
    }, []);

    const finish = (title: string | null) => {
        if(isDone.current) return;
        isDone.current = true;
        if(title === null || title === '' || title === value) onCancel();
        else onCommit(title);
    };

    const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if(event.key === 'Enter'){
            event.preventDefault();
            finish(text.trim());
        }
        if(event.key === 'Escape'){
            event.preventDefault();
            finish(null);
        }
    };

    return (
        <input
            ref={field}
            value={text}
            maxLength={MAX_TITLE}
            aria-label='Chat name'
            onChange={(event) => setText(event.target.value)}
            onFocus={() => {
                hasFocus.current = true;
            }}
            onBlur={() => {
                if(hasFocus.current) finish(text.trim());
            }}
            onKeyDown={keyDown}
            className='h-full min-w-0 flex-1 rounded-md bg-transparent px-2 text-[13px] font-medium text-foreground outline-none ring-1 ring-inset ring-foreground/20'
        />
    );
};

export default RenameField;
