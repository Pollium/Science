import { parsed } from '@/shared/utils/json';
import { call } from '@pollium/readable-react/http/call';
import { session } from '@pollium/readable-react/session/session';
import { OMNI_APP } from '@science/contracts/iam/domain';
import { omniRoutes } from '@science/contracts/iam/routes';
import { labRoutes } from '@science/contracts/labs/routes';
import typia from 'typia';

interface PendingHandoff{
    verifier: string;
    next: string | null;
}

const OMNI_URL = import.meta.env.VITE_OMNI_URL ?? '';
const OMNI_API_URL = import.meta.env.VITE_OMNI_API_URL ?? '';
const HANDOFF_KEY = 'science.handoff';
const VERIFIER_BYTES = 32;
const HOME = '/';

const parseHandoff = typia.json.createIsParse<PendingHandoff>();

const base64url = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export const isOmniSignIn = OMNI_URL !== '';

export const safeNext = (next: string | null): string => next !== null && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : HOME;

export const handoffUrl = async (next: string | null): Promise<string> => {
    const verifier = base64url(crypto.getRandomValues(new Uint8Array(VERIFIER_BYTES)));
    const pending: PendingHandoff = { verifier, next };
    sessionStorage.setItem(HANDOFF_KEY, JSON.stringify(pending));
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    const params = new URLSearchParams({ app: OMNI_APP, challenge: base64url(new Uint8Array(digest)) });
    if(next !== null) params.set('next', next);

    return `${OMNI_URL}/continue?${params}`;
};

export const takeHandoff = (): PendingHandoff | null => {
    const raw = sessionStorage.getItem(HANDOFF_KEY);
    sessionStorage.removeItem(HANDOFF_KEY);

    return raw === null ? null : parsed(parseHandoff, raw);
};

export const signInWith = async (code: string, verifier: string): Promise<void> => {
    const { token } = await call(omniRoutes.exchange, { base: OMNI_API_URL, body: { code, verifier } });
    await call(labRoutes.me, { headers: { Authorization: `Bearer ${token}` } });
    session.start(token);
};

export const signOut = (): void => {
    session.end();
    if(isOmniSignIn) window.location.replace(`${OMNI_URL}/sign-out?${new URLSearchParams({ app: OMNI_APP })}`);
};
