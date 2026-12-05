import { defineErrors } from '@pollium/readable-contracts/errors';

export const LiteratureErrors = defineErrors({ domain: 'Literature', causes: { QuestionNotFound: 404 } });
