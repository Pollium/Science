import { ThemeChoice, setTheme, themeChoice } from '@/shared/utils/theme';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useState } from 'react';

const NEXT: Record<ThemeChoice, ThemeChoice> = { system: 'light', light: 'dark', dark: 'system' };
const ICON = { system: Monitor, light: Sun, dark: Moon } as const;
const LABEL: Record<ThemeChoice, string> = { system: 'Theme follows the system', light: 'Light theme', dark: 'Dark theme' };

const ThemeMenu = () => {
    const [choice, setChoice] = useState<ThemeChoice>(themeChoice());
    const Icon = ICON[choice];

    const cycle = () => {
        const next = NEXT[choice];
        setTheme(next);
        setChoice(next);
    };

    return (
        <button type='button' aria-label={LABEL[choice]} title={LABEL[choice]} onClick={cycle} className='grid size-7 place-items-center rounded-md text-muted transition-colors hover:bg-hover hover:text-foreground'>
            <Icon className='size-[15px]' aria-hidden='true' />
        </button>
    );
};

export default ThemeMenu;
