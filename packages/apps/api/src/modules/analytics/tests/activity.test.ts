import Agent from '@/modules/agents/models/Agent';
import { seedPipelines } from '@/modules/sample/services/seeds/pipelines';
import { useApp } from '@tests/app';
import { signIn } from '@tests/researchers';
import { expectError, request } from '@pollium/readable/testing/request';
import { analyticsRoutes } from '@science/contracts/analytics/routes';
import { describe, expect, it } from 'vitest';

describe('activity', () => {
    const ctx = useApp();

    it('counts the agents working now, in all and per pipeline of the lab', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const grace = await signIn(ctx.app, 'grace@lab.test');
        await seedPipelines(ada.labId);
        await seedPipelines(grace.labId);
        const activity = (await request(ctx.app, analyticsRoutes.activity, { as: ada.researcherId })).data();
        const working = await Agent.find({ where: { status: 'working' } });
        const theirs = (pipelineId: string) => activity.pipelines.some((entry) => entry.pipelineId === pipelineId);

        expect(activity.working).toBe(activity.pipelines.reduce((sum, entry) => sum + entry.working, 0));
        expect(activity.working).toBe(working.filter((agent) => theirs(agent.pipelineId)).length);
        expect(activity.working).toBeGreaterThan(0);
        expect(activity.working).toBeLessThan(working.length);
        expectError(await request(ctx.app, analyticsRoutes.activity, {}), 401, 'Auth::Unauthorized');
    });
});
