import { gateway } from '@pollium/readable-contracts/gateway';
import { get, post } from '@pollium/readable-contracts/routing';
import { PipelineWatch, Terminal, TerminalEnded, TerminalLines } from './domain';

export const terminalRoutes = {
    list: get<Terminal[]>('/pipelines/:id/terminals'),
    read: get<Terminal>('/terminals/:id'),
    kill: post<never, Terminal>('/terminals/:id/kill')
};

export interface TerminalFrames{
    'terminal.opened': Terminal;
    'terminal.lines': TerminalLines;
    'terminal.ended': TerminalEnded;
}

export interface TerminalMessages{
    'terminals.watch': PipelineWatch;
    'terminals.leave': PipelineWatch;
}

export const terminalGateway = gateway<TerminalFrames, TerminalMessages>('/terminals/live');
