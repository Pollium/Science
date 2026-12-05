import { Gateway, RoleModel } from '@science/contracts/gateways/domain';

export const gateways: Gateway[] = [
    {
        id: 'pollium',
        name: 'Pollium Gateway',
        baseUrl: 'https://gateway.pollium.io',
        keyHint: 'snt_Wqiz…hOQI',
        isDefault: true,
        endpoints: [
            { capability: 'chat', path: '/v1/chat/completions', protocol: 'OpenAI-compatible, streamed' },
            { capability: 'search', path: '/res/v1/llm/context', protocol: 'Brave LLM context' }
        ],
        models: ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-sonnet-4-5'],
        requestsToday: 18_420,
        costTodayUsd: 96.3
    }
];

export const roleModels: RoleModel[] = [
    { role: 'orchestrator', model: 'claude-opus-5-5' },
    { role: 'lead', model: 'claude-opus-5-5' },
    { role: 'surveyor', model: 'claude-sonnet-5-5' },
    { role: 'novelty', model: 'claude-opus-5-5' },
    { role: 'methodologist', model: 'claude-opus-5-5' },
    { role: 'environment', model: 'claude-sonnet-5-5' },
    { role: 'experimenter', model: 'claude-sonnet-5-5' },
    { role: 'analyst', model: 'claude-opus-5-5' },
    { role: 'figures', model: 'claude-sonnet-5-5' },
    { role: 'writer', model: 'claude-opus-5-5' },
    { role: 'editor', model: 'claude-opus-5-5' },
    { role: 'reviewer', model: 'claude-opus-5-5' },
    { role: 'citations', model: 'claude-sonnet-5-5' }
];
