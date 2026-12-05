export interface Back{
    to: string;
    label: string;
}

export const backOf = (state: unknown): Back | null => {
    if(typeof state !== 'object' || state === null || !('back' in state) || !('backLabel' in state)) return null;
    const { back, backLabel } = state;

    return typeof back === 'string' && typeof backLabel === 'string' ? { to: back, label: backLabel } : null;
};

export const backTo = (to: string, label: string) => ({ back: to, backLabel: label });
