import { defineErrors } from '@pollium/readable-contracts/errors';

export const FleetErrors = defineErrors({ domain: 'Fleet', causes: { UnknownTemplate: 500 } });
