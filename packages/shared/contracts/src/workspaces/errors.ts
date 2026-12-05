import { defineErrors } from '@pollium/readable-contracts/errors';

export const WorkspaceErrors = defineErrors({ domain: 'Workspace', causes: { NotFound: 404, WriterUnavailable: 502 } });
