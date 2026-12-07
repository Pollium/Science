import { defineErrors } from '@pollium/readable-contracts/errors';

export const PipelineErrors = defineErrors({ domain: 'Pipeline', causes: { NotFound: 404, Finished: 409, Untitled: 400, ProjectMissing: 400, UnknownTemplate: 400, UnknownCluster: 400, UnknownGateway: 400, Moving: 409, NotPaused: 409, Busy: 409, ClusterOffline: 409 } });
