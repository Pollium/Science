import { get, post, put } from '@pollium/readable-contracts/routing';
import { Gateway, GatewayInput, GatewayStatus, RoleModel } from './domain';

export const gatewayRoutes = {
    list: get<Gateway[]>('/gateways'),
    create: post<GatewayInput, Gateway>('/gateways'),
    status: get<GatewayStatus>('/gateways/:id/status'),
    roleModels: get<RoleModel[]>('/role-models'),
    assignModel: put<RoleModel, RoleModel>('/role-models')
};
