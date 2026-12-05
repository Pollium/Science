import UsageEvent from '@/modules/analytics/models/UsageEvent';
import { recordUsage } from '@/modules/analytics/services/usage';
import { useApp } from '@tests/app';
import { signIn } from '@tests/researchers';
import { expectError, request } from '@pollium/readable/testing/request';
import { analyticsRoutes } from '@science/contracts/analytics/routes';
import { describe, expect, it } from 'vitest';

const MINUTE_MS = 60_000;

const ago = (minutes: number): Date => new Date(Date.now() - minutes * MINUTE_MS);

describe('metrics', () => {
    const ctx = useApp();

    it('answers the six metrics with no usage as empty series', async () => {
        const { researcherId } = await signIn(ctx.app, 'ada@lab.test');
        const day = (await request(ctx.app, analyticsRoutes.metrics, { as: researcherId, query: { range: '24h' } })).data();
        const week = (await request(ctx.app, analyticsRoutes.metrics, { as: researcherId, query: { range: '7d' } })).data();

        expect(day.map((metric) => metric.id)).toEqual(['spend', 'messages', 'tokens', 'compute', 'objections', 'exported']);
        expect(day.every((metric) => metric.points.length === 48 && metric.bucketMinutes === 30 && metric.change === null)).toBe(true);
        expect(week.every((metric) => metric.points.length === 42 && metric.bucketMinutes === 240)).toBe(true);
        expect(day.flatMap((metric) => metric.points).some((point) => point !== 0)).toBe(false);
    });

    it('buckets the ledger and compares it with the window before', async () => {
        const { researcherId, labId } = await signIn(ctx.app, 'ada@lab.test');
        await recordUsage(labId, 'spend', 2);
        await UsageEvent.insert([
            UsageEvent.create({ labId, metric: 'spend', amount: 3, pipelineId: null, gatewayId: null, at: ago(40) }),
            UsageEvent.create({ labId, metric: 'spend', amount: 4, pipelineId: null, gatewayId: null, at: ago(25 * 60) }),
            UsageEvent.create({ labId, metric: 'compute', amount: 1.5, pipelineId: null, gatewayId: null, at: ago(3 * 24 * 60) })
        ]);
        const day = (await request(ctx.app, analyticsRoutes.metrics, { as: researcherId, query: { range: '24h' } })).data();
        const week = (await request(ctx.app, analyticsRoutes.metrics, { as: researcherId, query: { range: '7d' } })).data();
        const spend = day.find((metric) => metric.id === 'spend');
        const weekSpend = week.find((metric) => metric.id === 'spend');

        expect(spend?.points.slice(-2)).toEqual([3, 2]);
        expect(spend?.change).toBeCloseTo(25);
        expect(weekSpend?.points.at(-1)).toBe(5);
        expect(weekSpend?.points.reduce((total, point) => total + point, 0)).toBe(9);
        expect(week.find((metric) => metric.id === 'compute')?.points.reduce((total, point) => total + point, 0)).toBe(1.5);
        expect(day.find((metric) => metric.id === 'compute')?.points.some((point) => point !== 0)).toBe(false);
    });

    it('keeps another lab out of the ledger', async () => {
        const { labId } = await signIn(ctx.app, 'ada@lab.test');
        const other = await signIn(ctx.app, 'grace@lab.test');
        await recordUsage(labId, 'tokens', 1_200);
        const day = (await request(ctx.app, analyticsRoutes.metrics, { as: other.researcherId, query: { range: '24h' } })).data();

        expect(day.find((metric) => metric.id === 'tokens')?.points.some((point) => point !== 0)).toBe(false);
    });

    it('refuses an unknown range', async () => {
        const { researcherId } = await signIn(ctx.app, 'ada@lab.test');

        expectError(await request(ctx.app, analyticsRoutes.metrics, { as: researcherId, query: { range: '30d' } }), 400, 'Request::ValidationFailed');
    });

    it('refuses a caller without a session', async () => {
        expectError(await request(ctx.app, analyticsRoutes.metrics, { query: { range: '24h' } }), 401, 'Auth::Unauthorized');
    });
});
