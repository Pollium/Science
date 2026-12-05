import { MachineFacts } from '@science/contracts/clusters/domain';
import { RunnerCredential } from '@science/contracts/runner/domain';
import { runnerRoutes } from '@science/contracts/runner/routes';
import typia from 'typia';

interface Granted{
    data: RunnerCredential;
}

interface Refused{
    error: string;
}

const parseGranted = typia.json.createIsParse<Granted>();
const parseRefused = typia.json.createIsParse<Refused>();

export class ExchangeError extends Error{}

const readOf = <T>(parse: (text: string) => T | null, text: string): T | null => {
    try{
        return parse(text);
    }catch{
        return null;
    }
};

export const apiBase = (api: string): string => api.replace(/\/+$/, '');

export const exchange = async (api: string, token: string, facts: MachineFacts): Promise<RunnerCredential> => {
    const response = await fetch(`${apiBase(api)}${runnerRoutes.exchange.path}`, {
        method: runnerRoutes.exchange.method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, facts })
    });
    const text = await response.text();
    const granted = response.ok ? readOf(parseGranted, text) : null;
    if(granted !== null) return granted.data;
    const refused = readOf(parseRefused, text);

    throw new ExchangeError(refused === null ? `The api answered ${response.status}` : refused.error);
};
