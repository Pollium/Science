import { del, get, post, put } from '@pollium/readable-contracts/routing';
import { Cluster, ConnectGrant, ConnectState, RenameClusterInput } from './domain';

export const clusterRoutes = {
    list: get<Cluster[]>('/clusters'),
    read: get<Cluster>('/clusters/:id'),
    rename: put<RenameClusterInput, Cluster>('/clusters/:id/name'),
    remove: del('/clusters/:id'),
    connect: post<never, ConnectGrant>('/clusters/connect-tokens'),
    connection: get<ConnectState>('/clusters/connect-tokens/:id')
};
