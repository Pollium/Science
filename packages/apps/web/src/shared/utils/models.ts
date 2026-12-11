const LABELS: Record<string, string> = {
    'claude-opus-5-5': 'Claude Opus 5.5',
    'claude-sonnet-5-5': 'Claude Sonnet 5.5',
    'claude-sonnet-4-5': 'Claude Sonnet 4.5'
};

export const modelLabel = (model: string): string => LABELS[model] ?? model;
