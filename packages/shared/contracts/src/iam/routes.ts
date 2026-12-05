import { get, post } from '@pollium/readable-contracts/routing';
import { OmniExchangeInput, OmniMember, OmniOrganization, OmniSession, OmniUser, WebhookEnvelope } from './domain';

export const iamRoutes = {
    webhook: post<WebhookEnvelope>('/iam/webhooks')
};

export const omniRoutes = {
    exchange: post<OmniExchangeInput, OmniSession>('/auth/oauth/exchange'),
    user: get<OmniUser>('/directory/users/:userId'),
    organization: get<OmniOrganization>('/directory/organizations/:orgId'),
    members: get<OmniMember[]>('/directory/organizations/:orgId/members')
};
