import { defineErrors } from '@pollium/readable-contracts/errors';

export const IamErrors = defineErrors({
    domain: 'Iam',
    causes: {
        MissingRole: 403,
        DirectoryUnavailable: 502,
        InvalidSignature: 401,
        MalformedDelivery: 400
    }
});
