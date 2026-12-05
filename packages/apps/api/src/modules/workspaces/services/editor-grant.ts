import { jwtSecret } from '@pollium/readable/app/config';
import { createHmac, timingSafeEqual } from 'node:crypto';

export interface EditorGrant{
    workspaceId: string;
    researcherId: string;
    expiresAt: number;
}

export const EDITOR_COOKIE = 'science_editor';
export const EDITOR_TTL_MS = 12 * 3_600_000;
const WEB_API = '/api';
const FOLDER = '/workspace';
const KEY_PURPOSE = 'science-editor';
const SECOND_MS = 1_000;

export const editorPathOf = (workspaceId: string): string => `${WEB_API}/workspaces/${workspaceId}/editor`;

export const editorUrlOf = (workspaceId: string): string => `${editorPathOf(workspaceId)}/?folder=${FOLDER}`;

const signatureOf = (payload: string): Buffer => {
    const key = createHmac('sha256', jwtSecret()).update(KEY_PURPOSE).digest();

    return createHmac('sha256', key).update(payload).digest();
};

const payloadOf = ({ workspaceId, researcherId, expiresAt }: EditorGrant): string => `${workspaceId}.${researcherId}.${expiresAt}`;

export const editorCookieOf = (grant: EditorGrant, isSecure: boolean): string => {
    const payload = payloadOf(grant);
    const attributes = [
        `${EDITOR_COOKIE}=${payload}.${signatureOf(payload).toString('base64url')}`,
        `Path=${editorPathOf(grant.workspaceId)}`,
        `Max-Age=${Math.floor((grant.expiresAt - Date.now()) / SECOND_MS)}`,
        'HttpOnly',
        'SameSite=Strict'
    ];

    return [...attributes, ...isSecure ? ['Secure'] : []].join('; ');
};

const grantOf = (value: string, now: number): EditorGrant | null => {
    const [workspaceId = '', researcherId = '', expires = '', signature = '', ...rest] = value.split('.');
    const grant = { workspaceId, researcherId, expiresAt: Number(expires) };
    const expected = signatureOf(payloadOf(grant));
    const given = Buffer.from(signature, 'base64url');
    if(rest.length > 0 || given.length !== expected.length || !timingSafeEqual(given, expected)) return null;

    return grant.expiresAt > now ? grant : null;
};

export const editorGrantIn = (cookies: string | undefined, workspaceId: string, now: number): EditorGrant | null => {
    const values = (cookies ?? '').split(';').map((cookie) => cookie.trim()).filter((cookie) => cookie.startsWith(`${EDITOR_COOKIE}=`));
    const grants = values.map((cookie) => grantOf(cookie.slice(EDITOR_COOKIE.length + 1), now));

    return grants.find((grant) => grant?.workspaceId === workspaceId) ?? null;
};

export const withoutEditorCookie = (cookies: string): string => cookies.split(';').map((cookie) => cookie.trim()).filter((cookie) => cookie !== '' && !cookie.startsWith(`${EDITOR_COOKIE}=`)).join('; ');
