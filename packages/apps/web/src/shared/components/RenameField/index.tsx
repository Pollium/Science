import { KeyboardEvent, useEffect, useRef, useState } from 'react';

interface RenameFieldProps{
    value: string;
    label: string;
    className: string;
    onCommit: (name: string) => void;
    onCancel: () => void;
}

const MAX_NAME = 120;

const RenameField = ({ value, label, className, onCommit, onCancel }: RenameFieldProps) => {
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

    const finish = (name: string | null) => {
        if(isDone.current) return;
        isDone.current = true;
        if(name === null || name === '' || name === value) onCancel();
        else onCommit(name);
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
            maxLength={MAX_NAME}
            aria-label={label}
            onChange={(event) => setText(event.target.value)}
            onFocus={() => {
                hasFocus.current = true;
            }}
            onBlur={() => {
                if(hasFocus.current) finish(text.trim());
            }}
            onKeyDown={keyDown}
            className={`rounded-md bg-transparent font-medium text-foreground outline-none ring-1 ring-inset ring-foreground/20 ${className}`}
        />
    );
};

export default RenameField;
