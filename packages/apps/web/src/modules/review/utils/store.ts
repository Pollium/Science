const signedClaims = new Map<string, string[]>();
const listeners = new Set<() => void>();
const NONE: string[] = [];

export const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener);

    return () => listeners.delete(listener);
};

export const signedOf = (reviewId: string): string[] => signedClaims.get(reviewId) ?? NONE;

export const setSigned = (reviewId: string, signed: string[]): void => {
    signedClaims.set(reviewId, signed);
    for(const listener of listeners) listener();
};
