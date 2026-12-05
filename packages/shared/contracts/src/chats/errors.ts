import { defineErrors } from '@pollium/readable-contracts/errors';

export const ChatErrors = defineErrors({ domain: 'Chat', causes: { NotFound: 404, Busy: 409, EmptyTurn: 400, FilesTooLarge: 413, InvalidTitle: 400 } });
