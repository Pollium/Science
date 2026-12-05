import { defineErrors } from '@pollium/readable-contracts/errors';

export const ProjectErrors = defineErrors({ domain: 'Project', causes: { NotFound: 404, Unreadable: 400, PathOutside: 400, NotRegular: 400, FileTooLarge: 413, TooLarge: 413, TooManyFiles: 413, NoMainFile: 400, MainTaken: 400 } });
