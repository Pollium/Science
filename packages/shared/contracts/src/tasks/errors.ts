import { defineErrors } from '@pollium/readable-contracts/errors';

export const TaskErrors = defineErrors({ domain: 'Task', causes: { NotFound: 404, Untitled: 400 } });
