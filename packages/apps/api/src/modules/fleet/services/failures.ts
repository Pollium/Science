import { RuntimeError, baseCodeOf } from '@pollium/readable-contracts/errors';

const REASONS: Record<string, string> = {
    'Runner::Offline': 'the machine is offline',
    'Runner::NoRuntime': 'the machine has no container runtime',
    'Runner::ContainerFailed': 'the container failed to start',
    'Runner::FileMissing': 'the file does not exist',
    'Runner::OutsideWorkspace': 'the path is outside the workspace, hidden, or inside paper/build',
    'Runner::OutsideRoot': 'the workspace folder is outside the runner\'s root',
    'Runner::NotText': 'only text files and the figures LaTeX includes can be written this way',
    'Runner::ArchiveCorrupt': 'the copy did not match the original',
    'Runner::ArchiveMissing': 'the machine lost the copy before it finished',
    'Runner::ForeignFolder': 'the machine holds a folder at that place that it did not make',
    'Pipeline::Busy': 'an agent was still in the middle of a step after five minutes',
    'Gateway::Timeout': 'the machine did not answer in time',
    'Gateway::Closed': 'the machine disconnected'
};

export const reasonOf = (error: RuntimeError): string => {
    const reason = REASONS[baseCodeOf(error.message)];

    return reason === undefined ? error.message : `${reason} (${error.message})`;
};
