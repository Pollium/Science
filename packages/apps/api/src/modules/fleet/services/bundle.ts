export interface BundledFile{
    path: string;
    text: string;
}

const REPOSITORY = '../../../../../../../';
const TEMPLATES = `${REPOSITORY}templates/`;
const CRAFT = `${REPOSITORY}craft/`;
const BUILD_SETTINGS = 'latexmkrc';
const SETTINGS_TEMPLATE = 'arxiv';
const PART = /^## Part (\d+) /;

const templateSources = import.meta.glob<string>(['../../../../../../../templates/*/**/*', '!**/sample/**', '!**/template.json'], { query: '?raw', import: 'default', eager: true });

const craftSources = import.meta.glob<string>('../../../../../../../craft/{prose_lint.py,figkit.py,ready_check.py,science.mplstyle,writing.md,figures.md}', { query: '?raw', import: 'default', eager: true });

const filesUnder = (sources: Record<string, string>, folder: string): BundledFile[] => Object.entries(sources)
    .filter(([key]) => key.startsWith(folder))
    .map(([key, text]) => ({ path: key.slice(folder.length), text }));

export const hasTemplate = (templateId: string): boolean => filesUnder(templateSources, `${TEMPLATES}${templateId}/`).length > 0;

export const buildSettings = (): BundledFile[] => filesUnder(templateSources, `${TEMPLATES}${SETTINGS_TEMPLATE}/`).filter((file) => file.path === BUILD_SETTINGS);

export const templateFiles = (templateId: string): BundledFile[] => {
    const files = filesUnder(templateSources, `${TEMPLATES}${templateId}/`);
    if(files.some((file) => file.path === BUILD_SETTINGS)) return files;

    return [...files, ...buildSettings()];
};

export const craftFiles = (): BundledFile[] => filesUnder(craftSources, CRAFT);

export const standardPart = (file: 'writing.md' | 'figures.md', part: number): string => {
    const lines = craftSources[`${CRAFT}${file}`].split('\n');
    const start = lines.findIndex((line) => PART.exec(line)?.[1] === String(part));
    const end = lines.findIndex((line, index) => index > start && PART.test(line));

    return lines.slice(start, end).join('\n').replace(/\n---\s*$/, '').trim();
};
