import { gateway } from '@pollium/readable-contracts/gateway';
import { post } from '@pollium/readable-contracts/routing';
import { ConnectExchange, RunnerCredential, RunnerMessages } from './domain';

export const runnerRoutes = {
    exchange: post<ConnectExchange, RunnerCredential>('/runner/credentials')
};

export const runnerGateway = gateway<Record<never, never>, RunnerMessages>('/runner/live');
