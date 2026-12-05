import { useChannel } from '@pollium/readable-react/live/useChannel';
import { setData } from '@pollium/readable-react/query/data';
import { Query, useQuery } from '@pollium/readable-react/query/useQuery';
import { Terminal, TerminalEnded, TerminalLines } from '@science/contracts/terminals/domain';
import { terminalGateway, terminalRoutes } from '@science/contracts/terminals/routes';

const SCROLLBACK = 600;

const change = (pipelineId: string, next: (terminals: Terminal[]) => Terminal[]) => {
    setData(terminalRoutes.list, { path: { id: pipelineId } }, (terminals) => terminals === undefined ? undefined : next(terminals));
};

const opened = (terminal: Terminal) => change(terminal.pipelineId, (terminals) => [terminal, ...terminals.filter((each) => each.id !== terminal.id)]);

const appended = ({ id, pipelineId, lines }: TerminalLines) => change(pipelineId, (terminals) => terminals.map((terminal) => terminal.id === id ? { ...terminal, lines: [...terminal.lines, ...lines].slice(-SCROLLBACK) } : terminal));

const ended = ({ id, pipelineId, state, exitCode }: TerminalEnded) => change(pipelineId, (terminals) => terminals.map((terminal) => terminal.id === id ? { ...terminal, state, exitCode } : terminal));

export const useTerminals = (pipelineId: string): Query<Terminal[]> => {
    const list = useQuery(terminalRoutes.list, { path: { id: pipelineId } });
    useChannel(terminalGateway, { 'terminal.opened': opened, 'terminal.lines': appended, 'terminal.ended': ended }, { join: ['terminals.watch', { pipelineId }, 'terminals.leave'] });

    return list;
};
