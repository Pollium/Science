import { defineErrors } from '@pollium/readable-contracts/errors';

export const GatewayErrors = defineErrors({
    domain: 'Gateway',
    causes: {
        NotFound: 404,
        Incomplete: 400,
        InvalidUrl: 400,
        KeyRefused: 422,
        Unreachable: 502,
        UnknownModel: 422
    }
});
