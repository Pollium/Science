import { defineErrors } from '@pollium/readable-contracts/errors';

export const RunnerErrors = defineErrors({
    domain: 'Runner',
    causes: {
        Offline: 503,
        UnsupportedProtocol: 426,
        MalformedRequest: 400,
        MalformedAnswer: 502,
        OutsideRoot: 403,
        OutsideWorkspace: 403,
        ForeignFolder: 403,
        FileMissing: 404,
        NotText: 415,
        NoRuntime: 503,
        ContainerFailed: 500,
        ExecMissing: 404,
        ArchiveMissing: 404,
        ArchiveCorrupt: 422
    }
});
