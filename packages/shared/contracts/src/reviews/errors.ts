import { defineErrors } from '@pollium/readable-contracts/errors';

export const ReviewErrors = defineErrors({ domain: 'Review', causes: { NotFound: 404, Decided: 409, NoteMissing: 400, CommentNotFound: 404 } });
