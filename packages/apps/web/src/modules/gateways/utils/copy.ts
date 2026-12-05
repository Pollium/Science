import { copyFor } from '@pollium/readable-react/errors/copy';
import { GatewayErrors } from '@science/contracts/gateways/errors';

export const gatewayCopy = copyFor(GatewayErrors, {
    NotFound: 'That gateway is no longer in this lab.',
    Incomplete: 'Give the gateway a name and an API key.',
    InvalidUrl: 'The base URL has to start with http:// or https://.',
    KeyRefused: 'The gateway turned the key away. Check it and try again.',
    Unreachable: 'Nothing answered at that address. Check the base URL.',
    UnknownModel: 'None of the lab\'s gateways serves that model.'
});
