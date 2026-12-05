import { LucideIcon } from 'lucide-react';

export interface ComposerIntent{
    key: string;
    label: string;
    name: string;
    prompt: string;
    description: string;
    keywords: string;
    icon: LucideIcon;
}

export interface CommandCopy{
    label: string;
    description: string;
    keywords: string;
    icon: LucideIcon;
}

export interface PickerCommand{
    key: string;
    label: string;
    description: string;
    keywords: string;
    icon: LucideIcon | null;
    isChosen: boolean;
    opensMore: boolean;
}

export interface ParsedTurn{
    intent: string | null;
    text: string;
}

const OPEN = /^\/([a-z-]*)$/i;
const PREFIX = /^\/([a-z-]+)(?:\s+([\s\S]*))?$/i;

export const queryOf = (value: string): string | null => OPEN.exec(value)?.[1]?.toLowerCase() ?? null;

const startsAWord = (haystack: string, needle: string): boolean => haystack.split(' ').some((word) => word.startsWith(needle));

export const matching = (commands: PickerCommand[], query: string): PickerCommand[] => {
    const needle = query.trim().toLowerCase();
    if(needle === '') return commands;

    return commands.filter((command) => command.key.startsWith(needle) || startsAWord(command.label.toLowerCase(), needle) || startsAWord(command.keywords, needle));
};

export const parseTurn = (value: string, intents: readonly ComposerIntent[]): ParsedTurn => {
    const match = PREFIX.exec(value);
    const intent = match === null ? undefined : intents.find((entry) => entry.key === match[1]?.toLowerCase());

    return intent === undefined || match === null ? { intent: null, text: value.trim() } : { intent: intent.key, text: (match[2] ?? '').trim() };
};

export const intentCommand = (intent: ComposerIntent): PickerCommand => ({
    key: intent.key,
    label: intent.label,
    description: intent.description,
    keywords: intent.keywords,
    icon: intent.icon,
    isChosen: false,
    opensMore: false
});
