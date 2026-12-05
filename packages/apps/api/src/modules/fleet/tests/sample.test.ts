import AgentService from '@/modules/agents/services/agents';
import AgentLoop from '@/modules/fleet/models/AgentLoop';
import FleetRun from '@/modules/fleet/models/FleetRun';
import { sweep } from '@/modules/fleet/services/sweep';
import { machineOf, queued, scriptedGateway, startPipeline } from '@/modules/fleet/tests/support';
import { aLab } from '@/modules/pipelines/tests/fixtures';
import ReviewService from '@/modules/reviews/services/reviews';
import { seedSample } from '@/modules/sample/services/sample';
import { sampleId } from '@/modules/sample/services/sample-id';
import { eventBus } from '@pollium/readable/events/EventBus';
import { useApp } from '@tests/app';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('the sample pipelines', () => {
    useApp();

    afterEach(() => {
        vi.unstubAllGlobals();
        vi.unstubAllEnvs();
    });

    it('never run, whatever the researcher does to them', async () => {
        const asked = scriptedGateway({});
        const ada = await aLab('ada@lab.test');
        await seedSample(ada.labId);
        const pipelineId = sampleId(ada.labId, 'pipeline:hea-cryo');
        const [review] = (await new ReviewService().listOf(ada.labId, pipelineId)).filter((entry) => entry.state === 'waiting');
        const before = queued().mock.calls.length;
        await new AgentService().send(ada.labId, pipelineId, { toId: sampleId(ada.labId, 'agent:hea-cryo:lead'), body: 'Go ahead.' });
        await new ReviewService().decide(ada.labId, pipelineId, review.id, { state: 'approved', note: '' });
        eventBus.emit('pipeline.resumed', { labId: ada.labId, pipelineId });
        await sweep();
        await eventBus.settled();

        expect(queued().mock.calls.length).toBe(before);
        expect(asked).toEqual([]);
        expect(await FleetRun.count()).toBe(0);
        expect(await AgentLoop.count()).toBe(0);
    });

    it('starts nothing when FLEET_ENABLED is false', async () => {
        vi.stubEnv('FLEET_ENABLED', 'false');
        const ada = await aLab('ada@lab.test');
        const before = queued().mock.calls.length;
        await startPipeline(ada.labId, await machineOf(ada.labId), {});
        await sweep();

        expect(queued().mock.calls.length).toBe(before);
        expect(await FleetRun.count()).toBe(0);
    });
});
