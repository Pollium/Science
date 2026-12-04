export type ThemeChoice = 'light' | 'dark' | 'system';

const STORAGE_KEY = 'science.theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

const stored = (): ThemeChoice => {
    const value = localStorage.getItem(STORAGE_KEY);

    return value === 'light' || value === 'dark' ? value : 'system';
};

const apply = (choice: ThemeChoice) => {
    const isDark = choice === 'dark' || (choice === 'system' && window.matchMedia(DARK_QUERY).matches);
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.classList.toggle('light', !isDark);
};

export const themeChoice = stored;

export const setTheme = (choice: ThemeChoice) => {
    localStorage.setItem(STORAGE_KEY, choice);
    apply(choice);
};

export const initTheme = () => {
    apply(stored());
    window.matchMedia(DARK_QUERY).addEventListener('change', () => apply(stored()));
};
