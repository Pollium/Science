import { PickerCommand } from '@/shared/utils/commands';
import { ScrollShadow } from '@heroui/react';
import { Check, ChevronRight } from 'lucide-react';

interface CommandPickerProps{
    id: string;
    label: string;
    commands: PickerCommand[];
    highlighted: number;
    onHighlight: (index: number) => void;
    onSelect: (key: string) => void;
}

const CommandPicker = ({ id, label, commands, highlighted, onHighlight, onSelect }: CommandPickerProps) => (
    <ScrollShadow
        hideScrollBar
        size={20}
        id={id}
        role='listbox'
        aria-label={label}
        className='absolute bottom-full left-0 z-30 mb-2 flex max-h-72 w-80 max-w-full flex-col gap-0.5 rounded-xl border border-line bg-raised/95 p-1.5 shadow-[0_18px_44px_-18px_rgba(0,0,0,0.35)] backdrop-blur-xl'
    >
        {commands.map((command, index) => {
            const Icon = command.icon;

            return (
                <button
                    key={command.key}
                    type='button'
                    role='option'
                    id={`${id}-${command.key}`}
                    aria-selected={index === highlighted}
                    onPointerDown={(event) => event.preventDefault()}
                    onPointerEnter={() => onHighlight(index)}
                    onClick={() => onSelect(command.key)}
                    className={`flex shrink-0 items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left ${index === highlighted ? 'bg-foreground/[0.06]' : ''}`}
                >
                    {Icon === null ? null : <Icon className='size-4 shrink-0 text-muted' aria-hidden='true' />}
                    <span className='flex min-w-0 flex-1 flex-col'>
                        <span className='truncate text-[13.5px] text-foreground'>{command.label}</span>
                        {command.description === '' ? null : <span className='line-clamp-2 text-[12px] leading-snug text-muted'>{command.description}</span>}
                    </span>
                    {command.isChosen ? <Check className='size-4 shrink-0 text-foreground' aria-hidden='true' /> : null}
                    {command.opensMore ? <ChevronRight className='size-4 shrink-0 text-muted' aria-hidden='true' /> : null}
                </button>
            );
        })}
    </ScrollShadow>
);

export default CommandPicker;
