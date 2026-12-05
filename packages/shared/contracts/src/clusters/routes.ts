import { get } from '@pollium/readable-contracts/routing';
import { Cluster } from './domain';

export const clusterRoutes = {
    list: get<Cluster[]>('/clusters'),
    read: get<Cluster>('/clusters/:id')
};
