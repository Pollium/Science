import { defineErrors } from '@pollium/readable-contracts/errors';

export const FleetErrors = defineErrors({ domain: 'Fleet', causes: { CommandsUnavailable: 503, UnknownTemplate: 500 } });
