import { defineErrors } from '@pollium/readable-contracts/errors';

export const ClusterErrors = defineErrors({
    domain: 'Cluster',
    causes: {
        NotFound: 404,
        InUse: 409,
        InvalidName: 400,
        TokenNotFound: 404,
        InvalidToken: 401,
        InvalidCredential: 401
    }
});
