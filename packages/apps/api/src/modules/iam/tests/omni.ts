import { uuidv7 } from '@pollium/readable/database/models';
import { OmniMember, OmniOrganization, OmniUser } from '@science/contracts/iam/domain';
import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, vi } from 'vitest';

export interface FakeOmni{
    users: Map<string, OmniUser>;
    organizations: Map<string, OmniOrganization>;
    members: Map<string, OmniMember[]>;
    asked: string[];
}

export const OMNI_KEY = 'test-omni-key';
const OMNI_URL = 'http://omni.test';
const SERVICE_KEY_HEADER = 'x-omni-key';
const SESSION_SECONDS = 604_800;
const SECOND_MS = 1_000;
const USER = /^\/directory\/users\/([^/]+)$/;
const ORGANIZATION = /^\/directory\/organizations\/([^/]+)$/;
const MEMBERS = /^\/directory\/organizations\/([^/]+)\/members$/;

const json = (status: number, body: object): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const found = (value: object | undefined): Response => value === undefined ? json(404, { error: 'Directory::NotFound' }) : json(200, { data: value });

const answerOf = (omni: FakeOmni, path: string): Response => {
    const userId = USER.exec(path)?.[1];
    if(userId !== undefined) return found(omni.users.get(userId));
    const rosterOf = MEMBERS.exec(path)?.[1];
    if(rosterOf !== undefined) return found(omni.members.get(rosterOf));
    const orgId = ORGANIZATION.exec(path)?.[1];

    return orgId === undefined ? json(404, { error: 'Request::NotFound' }) : found(omni.organizations.get(orgId));
};

export const nowSeconds = (): number => Math.floor(Date.now() / SECOND_MS);

export const useOmni = (): FakeOmni => {
    const omni: FakeOmni = { users: new Map(), organizations: new Map(), members: new Map(), asked: [] };

    beforeEach(() => {
        omni.asked.length = 0;
        vi.stubEnv('SIGN_IN', 'omni');
        vi.stubEnv('OMNI_API_URL', OMNI_URL);
        vi.stubEnv('OMNI_SERVICE_KEY', OMNI_KEY);
        vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
            const url = new URL(input instanceof Request ? input.url : input);
            omni.asked.push(url.pathname);
            if(url.origin !== OMNI_URL || new Headers(init?.headers).get(SERVICE_KEY_HEADER) !== OMNI_KEY) return json(401, { error: 'Auth::Unauthorized' });

            return answerOf(omni, url.pathname);
        }));
    });

    afterEach(() => {
        vi.unstubAllEnvs();
        vi.unstubAllGlobals();
    });

    return omni;
};

export const omniUser = (omni: FakeOmni, fullName: string, roles: string[] = []): OmniUser => {
    const user: OmniUser = { id: uuidv7(), fullName, email: `${fullName.toLowerCase()}@lab.test`, roles, activeOrgId: null };
    omni.users.set(user.id, user);

    return user;
};

export const omniOrganization = (omni: FakeOmni, name: string, roster: OmniMember[], isDefault = false): OmniOrganization => {
    const organization: OmniOrganization = { id: uuidv7(), name, isDefault };
    omni.organizations.set(organization.id, organization);
    omni.members.set(organization.id, roster);

    return organization;
};

export const omniToken = (sub: string, secret: string, issuedAt = nowSeconds()): string => {
    const part = (value: object): string => Buffer.from(JSON.stringify(value)).toString('base64url');
    const unsigned = `${part({ alg: 'HS256', typ: 'JWT' })}.${part({ sub, iat: issuedAt, exp: issuedAt + SESSION_SECONDS })}`;

    return `${unsigned}.${createHmac('sha256', secret).update(unsigned).digest('base64url')}`;
};

export const bearer = (token: string): Record<string, string> => ({ authorization: `Bearer ${token}` });
