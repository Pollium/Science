import { daysAgo, weekdayIndex } from '@/mock/time';
import { Gateway, RoleModel, UsageDay } from '@science/contracts/gateways/domain';

const COST_TODAY = 96.3;
const REQUESTS_TODAY = 18_420;

const EARLIER_DAYS: Omit<UsageDay, 'day'>[] = [
    { costUsd: 61.8, requests: 11_040 },
    { costUsd: 0, requests: 0 },
    { costUsd: 118.4, requests: 21_660 },
    { costUsd: 84.9, requests: 15_310 },
    { costUsd: 72.5, requests: 13_120 },
    { costUsd: 0, requests: 0 }
];

const weekSoFar = (): UsageDay[] => {
    const today = weekdayIndex();
    const earlier = EARLIER_DAYS.slice(0, today).map((usage, index) => ({ ...usage, day: daysAgo(today - index) }));

    return [...earlier, { day: daysAgo(0), costUsd: COST_TODAY, requests: REQUESTS_TODAY }];
};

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
        requestsToday: REQUESTS_TODAY,
        costTodayUsd: COST_TODAY,
        dailyBudgetUsd: 150,
        week: weekSoFar(),
        lastWeekCostUsd: 302.6
    }
];

export const roleModels: RoleModel[] = [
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
