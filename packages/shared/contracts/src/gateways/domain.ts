import { AgentRole } from '../agents/domain';

export type GatewayCapability = 'chat' | 'search';

export interface GatewayEndpoint{
    capability: GatewayCapability;
    path: string;
    protocol: string;
}

export interface Gateway{
    id: string;
    name: string;
    baseUrl: string;
    keyHint: string;
    isDefault: boolean;
    endpoints: GatewayEndpoint[];
    models: string[];
    requestsToday: number;
    costTodayUsd: number;
}

export interface GatewayInput{
    name: string;
    baseUrl: string;
    key: string;
}

export interface GatewayStatus{
    isReachable: boolean;
    canSearch: boolean;
}

export interface RoleModel{
    role: AgentRole;
    model: string;
}
