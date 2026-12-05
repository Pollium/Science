import { defineErrors } from '@pollium/readable-contracts/errors';

export const TerminalErrors = defineErrors({ domain: 'Terminal', causes: { NotFound: 404, MalformedWatch: 400 } });
