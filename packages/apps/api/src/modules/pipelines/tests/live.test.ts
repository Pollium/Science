import AgentService from '@/modules/agents/services/agents';
import { Signed, aLab, aPipeline } from '@/modules/pipelines/tests/fixtures';
import { testTokenFor } from '@pollium/readable/auth/authentication';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { liveGateway } from '@science/contracts/pipelines/live';
import { useApp } from '@tests/app';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const opened = (client: GatewayClient): Promise<void> => new Promise((resolve) => {
    const off = client.onStatus((status) => {
        if(status !== 'open') return;
        off();
        resolve();
    });
});

const nextFrame = (client: GatewayClient, type: string): Promise<unknown> => new Promise((resolve) => {
    const off = client.on(type, (data) => {
        off();
        resolve(data);
    });
});

describe('the live gateway', () => {
    const ctx = useApp();
    const clients: GatewayClient[] = [];
    let url = '';
    let ada: Signed;
    let grace: Signed;

    const connect = async (researcherId: string): Promise<GatewayClient> => {
        const client = new GatewayClient(url, { token: await testTokenFor(researcherId) });
        clients.push(client);
        await opened(client);

        return client;
    };

    beforeAll(async () => {
        const address = await ctx.app.listen({ port: 0, host: '127.0.0.1' });
        url = `${address.replace('http', 'ws')}${liveGateway.channel}`;
    });

    beforeEach(async () => {
        ada = await aLab('ada@lab.test');
        grace = await aLab('grace@lab.test');
    });

    afterEach(() => {
        for(const client of clients.splice(0)) client.close();
    });

    it('sends a lab the changes of its own pipelines only', async () => {
        const client = await connect(ada.researcherId);
        const frame = nextFrame(client, 'pipeline.changed');
        await aPipeline(grace.labId);
        const mine = await aPipeline(ada.labId);

        expect(await frame).toMatchObject({ id: mine.id });
    });

    it('lets a lab watch its own pipeline and nobody else\'s', async () => {
        const mine = await aPipeline(ada.labId);
        const theirs = await aPipeline(grace.labId);
        const client = await connect(ada.researcherId);
        await client.request('pipeline.watch', { pipelineId: mine.id });
        const frame = nextFrame(client, 'agent.changed');
        const [orchestrator] = await new AgentService().listOf(ada.labId, mine.id);
        await new AgentService().setStatus(orchestrator.id, { status: 'working', task: 'Writing the plan' });

        expect(await frame).toMatchObject({ id: orchestrator.id, status: 'working' });
        await expect(client.request('pipeline.watch', { pipelineId: theirs.id })).rejects.toThrow('Pipeline::NotFound');
    });
});
