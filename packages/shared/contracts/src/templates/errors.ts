import { defineErrors } from '@pollium/readable-contracts/errors';

export const TemplateErrors = defineErrors({ domain: 'Template', causes: { NotFound: 404 } });
