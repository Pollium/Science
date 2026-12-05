import { useQuery } from '@pollium/readable-react/query/useQuery';
import { gatewayRoutes } from '@science/contracts/gateways/routes';

export interface LeadModels{
    models: string[];
    lead: string;
}

const FALLBACK_MODEL = 'claude-opus-5-5';

export const useLeadModels = (): LeadModels => {
    const gateways = useQuery(gatewayRoutes.list).data ?? [];
    const roles = useQuery(gatewayRoutes.roleModels).data ?? [];
    const offered = gateways.find((gateway) => gateway.isDefault)?.models ?? [];
    const lead = roles.find((entry) => entry.role === 'lead')?.model ?? offered[0] ?? FALLBACK_MODEL;

    return { models: offered.length === 0 ? [lead] : offered, lead };
};
