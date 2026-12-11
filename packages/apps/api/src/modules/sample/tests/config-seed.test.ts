import Gateway from '@/modules/gateways/models/Gateway';
import { sampleId } from '@/modules/sample/services/sample-id';
import { seedConfig } from '@/modules/sample/services/seeds/config';
import { useApp } from '@tests/app';
import { signIn } from '@tests/researchers';
import { request } from '@pollium/readable/testing/request';
import { analyticsRoutes } from '@science/contracts/analytics/routes';
import { Metric } from '@science/contracts/analytics/domain';
import { gatewayRoutes } from '@science/contracts/gateways/routes';
import { describe, expect, it } from 'vitest';

const totalOf = (metrics: Metric[], id: string): number => metrics.find((metric) => metric.id === id)?.points.reduce((total, point) => total + point, 0) ?? 0;

describe('the sample config', () => {
    const ctx = useApp();

    it('gives the sample lab the Pollium gateway on the server\'s key', async () => {
        const { researcherId, labId } = await signIn(ctx.app, 'ada@lab.test');
        await seedConfig(labId);
        const listed = await request(ctx.app, gatewayRoutes.list, { as: researcherId });
        const [gateway] = listed.data();
        const stored = await Gateway.findOneByOrFail({ labId });

        expect(gateway).toMatchObject({ id: sampleId(labId, 'gateway:pollium'), name: 'Pollium Gateway', baseUrl: 'http://gateway.test', isDefault: true, keyHint: '…-key' });
        expect(gateway.models).toEqual(['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-sonnet-4-5']);
        expect(stored.encryptedKey).toBeNull();
        expect(JSON.stringify(stored)).not.toContain('test-key');
        expect(listed.body).not.toContain('test-key');
    });

    it('gives each role the model the mockup showed', async () => {
        const { researcherId, labId } = await signIn(ctx.app, 'ada@lab.test');
        await seedConfig(labId);
        const assigned = (await request(ctx.app, gatewayRoutes.roleModels, { as: researcherId })).data();

        expect(assigned.filter((entry) => entry.model === 'claude-sonnet-5-5').map((entry) => entry.role)).toEqual(['surveyor', 'environment', 'experimenter', 'figures', 'citations']);
        expect(assigned.filter((entry) => entry.model === 'claude-opus-5-5')).toHaveLength(8);
    });

    it('fills the ledger with a fortnight of work', async () => {
        const { researcherId, labId } = await signIn(ctx.app, 'ada@lab.test');
        await seedConfig(labId);
        const day = (await request(ctx.app, analyticsRoutes.metrics, { as: researcherId, query: { range: '24h' } })).data();
        const week = (await request(ctx.app, analyticsRoutes.metrics, { as: researcherId, query: { range: '7d' } })).data();
        const [gateway] = (await request(ctx.app, gatewayRoutes.list, { as: researcherId })).data();

        expect(totalOf(day, 'spend')).toBeCloseTo(96.3);
        expect(day.find((metric) => metric.id === 'spend')?.change).toBeCloseTo(12.4);
        expect(totalOf(day, 'objections')).toBe(9);
        expect(totalOf(week, 'tokens')).toBeCloseTo(84_200_000, -1);
        expect(week.find((metric) => metric.id === 'compute')?.change).toBeCloseTo(31);
        expect(week.find((metric) => metric.id === 'exported')?.change).toBeNull();
        expect(gateway.requestsToday).toBe(18_420);
        expect(gateway.costTodayUsd).toBeCloseTo(96.3);
    });
});
