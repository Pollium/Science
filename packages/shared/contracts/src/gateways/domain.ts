import { AgentRole } from '../agents/domain';

export type GatewayCapability = 'chat' | 'search';

export interface GatewayEndpoint{
    capability: GatewayCapability;
    path: string;
    protocol: string;
}

export interface UsageDay{
    day: string;
    costUsd: number;
    requests: number;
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
    dailyBudgetUsd: number;
    week: UsageDay[];
    lastWeekCostUsd: number;
}

export interface RoleModel{
    role: AgentRole;
    model: string;
}
