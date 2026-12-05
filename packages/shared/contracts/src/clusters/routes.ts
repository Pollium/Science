import { del, get, post } from '@pollium/readable-contracts/routing';
import { Cluster, ConnectGrant, ConnectState } from './domain';

export const clusterRoutes = {
    list: get<Cluster[]>('/clusters'),
    read: get<Cluster>('/clusters/:id'),
    remove: del('/clusters/:id'),
    connect: post<never, ConnectGrant>('/clusters/connect-tokens'),
    connection: get<ConnectState>('/clusters/connect-tokens/:id')
};
