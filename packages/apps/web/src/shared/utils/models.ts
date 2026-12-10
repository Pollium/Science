const LABELS: Record<string, string> = {
    'claude-opus-5-5': 'Claude Opus 5.5',
    'gemini-4-carbon': 'Gemini 4 Carbon',
    'claude-sonnet-4-5': 'Claude Sonnet 4.5'
};

export const modelLabel = (model: string): string => LABELS[model] ?? model;
