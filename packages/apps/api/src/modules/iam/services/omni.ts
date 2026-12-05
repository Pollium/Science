const OMNI_SIGN_IN = 'omni';
const TRAILING_SLASHES = /\/+$/;

export const isOmniSignIn = (): boolean => process.env.SIGN_IN === OMNI_SIGN_IN;

export const omniApiUrl = (): string => (process.env.OMNI_API_URL ?? '').replace(TRAILING_SLASHES, '');

export const omniServiceKey = (): string => process.env.OMNI_SERVICE_KEY ?? '';

export const omniRole = (): string | null => {
    const role = process.env.OMNI_ROLE?.trim() ?? '';

    return role === '' ? null : role;
};
