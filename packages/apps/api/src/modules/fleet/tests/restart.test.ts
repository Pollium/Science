import AgentService from '@/modules/agents/services/agents';
import { runnerUrl } from '@/modules/clusters/tests/support';
import AgentLoop from '@/modules/fleet/models/AgentLoop';
import FleetRun from '@/modules/fleet/models/FleetRun';
import { sweep } from '@/modules/fleet/services/sweep';
import { connectRunner, jobsRunner, machineOf, scriptedGateway, startPipeline, workspaceFiles } from '@/modules/fleet/tests/support';
import { Signed, aLab } from '@/modules/pipelines/tests/fixtures';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { useApp } from '@tests/app';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const DEAD_PROCESS = 'a-process-that-died';

describe('the engine after a restart', () => {
    const ctx = useApp();
    let url = '';
    let ada: Signed;
    let runner: GatewayClient | null = null;

    beforeAll(async () => {
        url = await runnerUrl(ctx.app);
    });

    beforeEach(async () => {
        ada = await aLab('ada@lab.test');
    });

    afterEach(() => {
        runner?.close();
        vi.unstubAllGlobals();
    });

    it('resumes a loop a dead process was stepping, from the history kept in the database', async () => {
        const asked = scriptedGateway({ 'Orchestrator': [{ calls: [{ name: 'add_task', args: { title: 'Read the two seed papers', owner: null } }] }, { text: 'Planned.' }, { text: 'Carrying on.' }] });
        const machine = await machineOf(ada.labId);
        runner = await connectRunner(url, workspaceFiles().answers);
        const drain = jobsRunner();
        const pipeline = await startPipeline(ada.labId, machine, {});
        await drain();
        const loop = await AgentLoop.findOneByOrFail({ pipelineId: pipeline.id });
        await AgentLoop.update({ id: loop.id }, { state: 'thinking', claimedBy: DEAD_PROCESS });
        await new AgentService().send(ada.labId, pipeline.id, { toId: loop.agentId, body: 'Did the seeds resolve?' });

        expect(await drain()).toEqual([]);
        expect(asked).toHaveLength(2);

        await sweep();

        expect(await drain()).toEqual([]);
        const resumed = asked[2].messages;
        expect(asked).toHaveLength(3);
        expect(resumed.find((message) => message.role === 'assistant' && message.tool_calls !== undefined)?.tool_calls?.map((call) => call.function.name)).toEqual(['add_task']);
        expect(resumed.find((message) => message.role === 'tool')?.content).toBe('Added task 1.');
        expect(resumed.at(-1)?.content).toBe('The researcher wrote to you: Did the seeds resolve?');
        expect((await AgentLoop.findOneByOrFail({ id: loop.id })).state).toBe('idle');
    });

    it('compacts a long history into a summary the agent keeps in its instructions', async () => {
        const reads = ['craft/writing.md', 'craft/figures.md', 'craft/prose_lint.py', 'craft/figkit.py'].map((path) => ({ name: 'read_file', args: { path } }));
        const asked = scriptedGateway({ 'Orchestrator': [{ calls: reads }, { text: 'I read the standards.' }] });
        const machine = await machineOf(ada.labId);
        runner = await connectRunner(url, workspaceFiles().answers);
        const drain = jobsRunner();
        const pipeline = await startPipeline(ada.labId, machine, {});

        expect(await drain()).toEqual([]);
        const loop = await AgentLoop.findOneByOrFail({ pipelineId: pipeline.id });
        expect(asked.map((entry) => entry.agent)).toEqual(['Orchestrator', 'Orchestrator', null]);
        expect(asked[2].messages[1].content).toContain('You were told: The researcher started a frontier pipeline');
        expect(asked[2].messages[1].content).toContain('You called read_file with {"path":"craft/writing.md"}.');
        expect(loop.summary).toBe('I created the surveyor and wrote the first tasks.');
        expect(loop.history).toEqual([{ role: 'user', content: 'Your earlier work in this pipeline is summarised in your instructions. Carry on from where you were.' }, { role: 'assistant', content: 'I read the standards.' }]);

        await new AgentService().send(ada.labId, pipeline.id, { toId: loop.agentId, body: 'What did you learn?' });

        expect(await drain()).toEqual([]);
        expect(asked[3].messages[0].content).toContain('## What you did earlier, in your own summary\nI created the surveyor and wrote the first tasks.');
        expect(asked[3].messages.slice(1).map((message) => message.role)).toEqual(['user', 'assistant', 'user']);
    });

    it('starts again a workspace a dead process was provisioning', async () => {
        const asked = scriptedGateway({ 'Orchestrator': [{ text: 'Planning.' }] });
        const machine = await machineOf(ada.labId);
        runner = await connectRunner(url, workspaceFiles().answers);
        const pipeline = await startPipeline(ada.labId, machine, {});
        await FleetRun.update({ pipelineId: pipeline.id }, { state: 'provisioning', claimedBy: DEAD_PROCESS });
        const drain = jobsRunner();
        await sweep();

        expect(await drain()).toEqual([]);
        expect((await FleetRun.findOneByOrFail({ pipelineId: pipeline.id })).state).toBe('running');
        expect(asked.map((entry) => entry.agent)).toEqual(['Orchestrator']);
    });
});
