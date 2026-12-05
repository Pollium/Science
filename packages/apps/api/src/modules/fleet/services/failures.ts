import { RuntimeError, baseCodeOf } from '@pollium/readable-contracts/errors';

const REASONS: Record<string, string> = {
    'Runner::Offline': 'the machine is offline',
    'Runner::NoRuntime': 'the machine has no container runtime',
    'Runner::ContainerFailed': 'the container failed to start',
    'Runner::FileMissing': 'the file does not exist',
    'Runner::OutsideWorkspace': 'the path is outside the workspace, hidden, or inside paper/build',
    'Runner::OutsideRoot': 'the workspace folder is outside the runner\'s root',
    'Runner::NotText': 'only text files can be read or written this way',
    'Gateway::Timeout': 'the machine did not answer in time',
    'Gateway::Closed': 'the machine disconnected',
    'Fleet::CommandsUnavailable': 'commands cannot run in workspaces yet'
};

export const reasonOf = (error: RuntimeError): string => {
    const reason = REASONS[baseCodeOf(error.message)];

    return reason === undefined ? error.message : `${reason} (${error.message})`;
};
