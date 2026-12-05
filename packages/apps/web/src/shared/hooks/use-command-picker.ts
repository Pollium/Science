import { CommandCopy, ComposerIntent, PickerCommand, intentCommand, matching, queryOf } from '@/shared/utils/commands';
import { KeyboardEvent, useState } from 'react';

interface PickerChoice{
    value: string;
    options: string[];
    labelOf: (option: string) => string;
    command: CommandCopy | undefined;
    onChange: (option: string) => void;
}

interface PickerOptions{
    value: string;
    intents: readonly ComposerIntent[];
    choice: PickerChoice | null;
    onValue: (value: string) => void;
    onIntent: (intent: string) => void;
}

const CHOICE = 'choice';

export const useCommandPicker = ({ value, intents, choice, onValue, onIntent }: PickerOptions) => {
    const [highlighted, setHighlighted] = useState(0);
    const [dismissed, setDismissed] = useState('');
    const [isChoosing, setChoosing] = useState(false);
    const command = choice?.command;
    const available = [
        ...intents.map(intentCommand),
        ...(command === undefined ? [] : [{ key: CHOICE, label: command.label, description: command.description, keywords: command.keywords, icon: command.icon, isChosen: false, opensMore: true }])
    ];
    const options: PickerCommand[] = choice === null ? [] : choice.options.map((option) => ({
        key: option,
        label: choice.labelOf(option),
        description: '',
        keywords: choice.labelOf(option).toLowerCase(),
        icon: null,
        isChosen: option === choice.value,
        opensMore: false
    }));
    const query = available.length === 0 ? null : queryOf(value);
    const commands = isChoosing ? options : query === null ? [] : matching(available, query);
    const isOpen = commands.length > 0 && (isChoosing || (query !== null && dismissed !== value));
    const active = Math.min(highlighted, Math.max(0, commands.length - 1));

    const select = (key: string) => {
        setHighlighted(0);
        setDismissed('');
        if(isChoosing){
            const picked = choice?.options.find((option) => option === key);
            if(picked !== undefined) choice?.onChange(picked);
            setChoosing(false);

            return;
        }
        onValue('');
        if(key === CHOICE) setChoosing(true);
        else onIntent(key);
    };

    const dismiss = () => {
        if(isChoosing) setChoosing(false);
        else setDismissed(value);
    };

    const keyDown = (event: KeyboardEvent<HTMLTextAreaElement>): boolean => {
        if(event.nativeEvent.isComposing || !isOpen) return false;
        if(event.key === 'ArrowDown' || event.key === 'ArrowUp'){
            event.preventDefault();
            setHighlighted(event.key === 'ArrowDown' ? Math.min(active + 1, commands.length - 1) : Math.max(active - 1, 0));

            return true;
        }
        if(event.key === 'Enter' || event.key === 'Tab'){
            event.preventDefault();
            const picked = commands[active];
            if(picked !== undefined) select(picked.key);

            return true;
        }
        if(event.key === 'Escape'){
            event.preventDefault();
            dismiss();

            return true;
        }

        return false;
    };

    return { commands, highlighted: active, isOpen, isChoosing, hasCommands: available.length > 0, onHighlight: setHighlighted, select, dismiss, keyDown };
};
