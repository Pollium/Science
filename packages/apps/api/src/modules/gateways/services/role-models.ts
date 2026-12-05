import { gatewaysOf } from '@/modules/gateways/services/gateways';
import RoleModel from '@/modules/gateways/models/RoleModel';
import { AgentRole } from '@science/contracts/agents/domain';
import { RoleModel as Assignment } from '@science/contracts/gateways/domain';
import { GatewayErrors } from '@science/contracts/gateways/errors';

const OPUS = 'claude-opus-5-5';
const SONNET = 'claude-sonnet-5-5';

export const ROLES: AgentRole[] = ['orchestrator', 'lead', 'surveyor', 'novelty', 'methodologist', 'environment', 'experimenter', 'analyst', 'figures', 'writer', 'editor', 'reviewer', 'citations'];

const SONNET_ROLES = new Set<AgentRole>(['surveyor', 'environment', 'experimenter', 'figures', 'citations']);

const offeredModels = async (labId: string): Promise<string[]> => [...new Set((await gatewaysOf(labId)).flatMap((gateway) => gateway.models))];

export const defaultModelOf = (role: AgentRole, offered: string[]): string => {
    const preferred = SONNET_ROLES.has(role) ? SONNET : OPUS;

    return offered.length === 0 || offered.includes(preferred) ? preferred : offered[0];
};

export const roleModelsOf = async (labId: string): Promise<Assignment[]> => {
    const [rows, offered] = await Promise.all([RoleModel.findBy({ labId }), offeredModels(labId)]);

    return ROLES.map((role) => ({ role, model: rows.find((row) => row.role === role)?.model ?? defaultModelOf(role, offered) }));
};

export const modelFor = async (labId: string, role: AgentRole): Promise<string> => {
    const row = await RoleModel.findOneBy({ labId, role });

    return row?.model ?? defaultModelOf(role, await offeredModels(labId));
};

export const assignModel = async (labId: string, { role, model }: Assignment): Promise<Assignment> => {
    if(!(await offeredModels(labId)).includes(model)) throw GatewayErrors.UnknownModel();
    const row = await RoleModel.findOneBy({ labId, role }) ?? RoleModel.create({ labId, role });
    row.model = model;
    await row.save();

    return { role, model };
};
