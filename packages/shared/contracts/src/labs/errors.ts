import { defineErrors } from '@pollium/readable-contracts/errors';

export const LabErrors = defineErrors({ domain: 'Lab', causes: { NoLab: 403, SignInClosed: 403 } });
