import { GatewayUsage, usageByGateway } from '@/modules/analytics/services/usage';
import Gateway from '@/modules/gateways/models/Gateway';
import { cipher, hintOf, keyHintOf, keyOf } from '@/modules/gateways/services/credentials';
import { CHAT_PATH, SEARCH_PATH } from '@/modules/gateways/services/llm';
import { listModels, probeChat, probeSearch } from '@/modules/gateways/services/probe';
import { findOrThrow } from '@pollium/readable/database/queries';
import { GatewayEndpoint, GatewayInput, GatewayStatus, Gateway as GatewayView } from '@science/contracts/gateways/domain';
import { GatewayErrors } from '@science/contracts/gateways/errors';

export const CHAT_ENDPOINT: GatewayEndpoint = { capability: 'chat', path: CHAT_PATH, protocol: 'OpenAI-compatible, streamed' };
export const SEARCH_ENDPOINT: GatewayEndpoint = { capability: 'search', path: SEARCH_PATH, protocol: 'Brave LLM context' };

const NO_USAGE: GatewayUsage = { requests: 0, spend: 0 };
const PROTOCOLS = ['http:', 'https:'];
const TRAILING_SLASHES = /\/+$/;

const viewOf = (gateway: Gateway, usage: GatewayUsage): GatewayView => ({
    id: gateway.id,
    name: gateway.name,
    baseUrl: gateway.baseUrl,
    keyHint: keyHintOf(gateway),
    isDefault: gateway.isDefault,
    endpoints: gateway.endpoints,
    models: gateway.models,
    requestsToday: usage.requests,
    costTodayUsd: usage.spend
});

const baseUrlOf = (raw: string): string => {
    const url = URL.parse(raw.trim());
    if(url === null || !PROTOCOLS.includes(url.protocol)) throw GatewayErrors.InvalidUrl();

    return `${url.origin}${url.pathname}`.replace(TRAILING_SLASHES, '');
};

export const gatewaysOf = (labId: string): Promise<Gateway[]> => Gateway.find({ where: { labId }, order: { isDefault: 'DESC', createdAt: 'ASC' } });

export const listGateways = async (labId: string): Promise<GatewayView[]> => {
    const [gateways, usage] = await Promise.all([gatewaysOf(labId), usageByGateway(labId)]);

    return gateways.map((gateway) => viewOf(gateway, usage.get(gateway.id) ?? NO_USAGE));
};

export const createGateway = async (labId: string, input: GatewayInput): Promise<GatewayView> => {
    const name = input.name.trim();
    const key = input.key.trim();
    if(name === '' || key === '') throw GatewayErrors.Incomplete();
    const access = { baseUrl: baseUrlOf(input.baseUrl), key };
    const [chat, canSearch, models] = await Promise.all([probeChat(access), probeSearch(access), listModels(access)]);
    if(chat === 'unreachable') throw GatewayErrors.Unreachable();
    if(chat === 'refused') throw GatewayErrors.KeyRefused();
    const gateway = await Gateway.create({
        labId,
        name,
        baseUrl: access.baseUrl,
        encryptedKey: cipher().encrypt(key),
        keyHint: hintOf(key),
        isDefault: !await Gateway.existsBy({ labId }),
        endpoints: canSearch ? [CHAT_ENDPOINT, SEARCH_ENDPOINT] : [CHAT_ENDPOINT],
        models
    }).save();

    return viewOf(gateway, NO_USAGE);
};

export const statusOf = async (labId: string, id: string): Promise<GatewayStatus> => {
    const gateway = await findOrThrow(Gateway, { id, labId }, GatewayErrors.NotFound);
    const access = { baseUrl: gateway.baseUrl, key: keyOf(gateway) };
    const [chat, canSearch] = await Promise.all([probeChat(access), probeSearch(access)]);

    return { isReachable: chat === 'answered', canSearch };
};
