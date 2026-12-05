import { ran } from '@/process';

export interface ContainerRuntime{
    command: string;
    label: string;
}

const RUNTIMES = ['docker', 'podman'];
const VERSION = /^(docker|podman) version (\d+)\.(\d+)/i;
const NAMES: Record<string, string> = { docker: 'Docker', podman: 'Podman' };

export const runtimeLabel = (output: string): string | null => {
    const [, name = '', major, minor] = VERSION.exec(output.trim()) ?? [];
    const label = NAMES[name.toLowerCase()];

    return label === undefined ? null : `${label} ${major}.${minor}`;
};

export const detectRuntime = async (): Promise<ContainerRuntime | null> => {
    for(const command of RUNTIMES){
        const outcome = await ran(command, ['--version']);
        const label = outcome.isOk ? runtimeLabel(outcome.stdout) : null;
        if(label !== null) return { command, label };
    }

    return null;
};
