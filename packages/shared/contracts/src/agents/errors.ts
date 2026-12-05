import { defineErrors } from '@pollium/readable-contracts/errors';

export const AgentErrors = defineErrors({ domain: 'Agent', causes: { NotFound: 404, EmptyMessage: 400 } });
