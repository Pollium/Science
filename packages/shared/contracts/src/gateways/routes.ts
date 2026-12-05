import { get } from '@pollium/readable-contracts/routing';
import { Gateway, RoleModel } from './domain';

export const gatewayRoutes = {
    list: get<Gateway[]>('/gateways'),
    roleModels: get<RoleModel[]>('/role-models')
};
