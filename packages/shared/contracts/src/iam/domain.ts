export const SIGNATURE_HEADER = 'omni-signature';

export const OMNI_APP = 'science';

export interface OmniExchangeInput{
    code: string;
    verifier: string;
}

export interface OmniSession{
    token: string;
}

export interface OmniUser{
    id: string;
    fullName: string;
    email: string;
    roles: string[];
    activeOrgId: string | null;
}

export interface OmniOrganization{
    id: string;
    name: string;
    isDefault: boolean;
}

export interface OmniMember{
    userId: string;
    role: string;
}

export interface SessionRevokedPayload{
    userId: string;
    cutoff: number;
}

export interface UserRemovedPayload{
    userId: string;
}

export interface ActiveOrgChangedPayload{
    userId: string;
    orgId: string;
}

export interface WebhookEvents{
    'session.revoked': SessionRevokedPayload;
    'user.removed': UserRemovedPayload;
    'user.activeOrg.changed': ActiveOrgChangedPayload;
}

export type WebhookType = keyof WebhookEvents;

export type WebhookDelivery = {
    [K in WebhookType]: {
        id: string;
        type: K;
        payload: WebhookEvents[K];
        occurredAt: string;
    };
}[WebhookType];

export interface WebhookEnvelope{
    id: string;
    type: string;
    payload: unknown;
    occurredAt: string;
}
