import { ago } from '@/mock/time';
import { Terminal, TerminalState } from '@science/contracts/terminals/domain';

const terminalOf = (id: string, pipelineId: string, agent: string, state: TerminalState, minutesAgo: number): Terminal => ({
    id,
    pipelineId,
    agentId: `${pipelineId}:${agent}`,
    title: '',
    cwd: '/workspace',
    command: '',
    state,
    exitCode: null,
    startedAt: ago(minutesAgo),
    lines: []
});

const terminals: Terminal[] = [
    terminalOf('ptm-lammps-085', 'ptm-thermal', 'exp-1', 'running', 131),
    terminalOf('ptm-lammps-090', 'ptm-thermal', 'exp-2', 'running', 58),
    terminalOf('ptm-classify', 'ptm-thermal', 'analyst', 'running', 37),
    terminalOf('ptm-lammps-095', 'ptm-thermal', 'exp-2', 'failed', 212),
    terminalOf('ptm-lammps-070', 'ptm-thermal', 'exp-1', 'finished', 364),
    terminalOf('ptm-figure-1', 'ptm-thermal', 'figures', 'finished', 24),
    terminalOf('ptm-latexmk', 'ptm-thermal', 'writer', 'idle', 96),
    terminalOf('ptm-environment', 'ptm-thermal', 'env', 'finished', 1_210),
    terminalOf('wre-figures', 'wre-revision', 'figures', 'finished', 1_900),
    terminalOf('mlip-train', 'mlip-uq', 'exp-1', 'finished', 9_800)
];

export const terminalsOf = (pipelineId: string): Terminal[] => terminals.filter((terminal) => terminal.pipelineId === pipelineId);
