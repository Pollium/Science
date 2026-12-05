import AgentService from '@/modules/agents/services/agents';
import AgentLoop from '@/modules/fleet/models/AgentLoop';
import FleetRun from '@/modules/fleet/models/FleetRun';
import { sweep } from '@/modules/fleet/services/sweep';
import { DEFAULT_TOKENS, connectRunner, machineOf, jobsRunner, scriptedGateway, startPipeline, workspaceFiles } from '@/modules/fleet/tests/support';
import { runnerUrl } from '@/modules/clusters/tests/support';
import DraftService from '@/modules/papers/services/drafts';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { Signed, aLab } from '@/modules/pipelines/tests/fixtures';
import TaskService from '@/modules/tasks/services/tasks';
import Workspace from '@/modules/workspaces/models/Workspace';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { useApp } from '@tests/app';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const PLAN = [
    { name: 'create_agent', args: { role: 'surveyor', name: 'Surveyor 1', lane: 'Literature', brief: 'Read the seed papers on classifier validation.', start: true } },
    { name: 'create_agent', args: { role: 'surveyor', name: 'Surveyor 2', lane: 'Literature', brief: 'Follow citations forward from Larsen et al. (2016).', start: true } },
    { name: 'create_agent', args: { role: 'novelty', name: 'Novelty', lane: 'Question', brief: 'Build the dossier once candidates arrive.', start: false } },
    { name: 'add_task', args: { title: 'Read the two seed papers', owner: 'Surveyor 1' } },
    { name: 'add_task', args: { title: 'Check whether the gap is open', owner: null } }
];

describe('the fleet starts a pipeline', () => {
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

    it('provisions the workspace, copies the template and lets the orchestrator create agents and tasks', async () => {
        const asked = scriptedGateway({ 'Orchestrator': [{ calls: PLAN }, { text: 'The surveyors are reading.' }], 'Surveyor 1': [{ text: 'Reading the seeds now.' }], 'Surveyor 2': [{ text: 'Following citations.' }] });
        const { files, answers } = workspaceFiles();
        const machine = await machineOf(ada.labId);
        runner = await connectRunner(url, answers);
        const drain = jobsRunner();
        const pipeline = await startPipeline(ada.labId, machine, { title: 'Stacking faults & melting' });

        expect(await drain()).toEqual([]);
        const read = await new PipelineService().read(ada.labId, pipeline.id);
        const agents = await new AgentService().listOf(ada.labId, pipeline.id);
        const tasks = await new TaskService().listOf(ada.labId, pipeline.id);
        const orchestrator = agents.find((agent) => agent.role === 'orchestrator');
        const workspace = await Workspace.findOneByOrFail({ pipelineId: pipeline.id });

        expect(read.workspaceId).toBe(workspace.id);
        expect(workspace.editorUrl).toBe(`/api/workspaces/${workspace.id}/editor/?folder=/workspace`);
        expect(files.get('paper/main.tex')).toContain('\\title{Stacking faults \\& melting}');
        expect([...files.keys()]).toEqual(expect.arrayContaining(['paper/latexmkrc', 'paper/sections/introduction.tex', 'paper/references.bib', 'craft/prose_lint.py', 'craft/figkit.py', 'craft/science.mplstyle']));
        expect(read.lanes).toEqual(['', 'Literature', 'Question']);
        expect(agents.map(({ name, role, lane, row }) => [name, role, lane, row])).toEqual([
            ['Orchestrator', 'orchestrator', 0, 0],
            ['Surveyor 1', 'surveyor', 1, 0],
            ['Surveyor 2', 'surveyor', 1, 1],
            ['Novelty', 'novelty', 2, 0]
        ]);
        expect(agents.find((agent) => agent.name === 'Novelty')?.status).toBe('planned');
        expect(tasks.map(({ title, ownerId, addedById }) => [title, ownerId, addedById])).toEqual([
            ['Read the two seed papers', agents[1].id, orchestrator?.id],
            ['Check whether the gap is open', null, orchestrator?.id]
        ]);
        expect(asked.map((entry) => entry.agent)).toEqual(['Orchestrator', 'Surveyor 1', 'Surveyor 2', 'Orchestrator']);
        expect(asked[1].messages.at(-1)?.content).toContain('Orchestrator created you as Surveyor 1, the surveyor of this pipeline, in the Literature lane.');
        expect(asked[1].messages.at(-1)?.content).toContain('Orchestrator gave you task 1: Read the two seed papers');
        expect(asked[0].tools).toEqual(expect.arrayContaining(['create_agent', 'add_task', 'advance_stage', 'ask_researcher']));
        expect(asked[1].tools).toEqual(expect.arrayContaining(['literature_search', 'add_paper', 'finish_task']));
        expect(asked[1].tools).not.toContain('create_agent');
        expect(read.spend.tokens).toBe(asked.length * DEFAULT_TOKENS);
        expect((await new DraftService().listOf(ada.labId, pipeline.id))[0].title).toBe('Stacking faults & melting');
        expect((await FleetRun.findOneByOrFail({ pipelineId: pipeline.id })).state).toBe('running');
        expect((await AgentLoop.findBy({ pipelineId: pipeline.id })).map((loop) => loop.state).sort()).toEqual(['idle', 'idle', 'idle', 'idle']);
    });

    it('waits for the machine when its runner is offline, and starts once it connects', async () => {
        const asked = scriptedGateway({ 'Orchestrator': [{ text: 'Planning.' }] });
        const drain = jobsRunner();
        const pipeline = await startPipeline(ada.labId, await machineOf(ada.labId), {});
        const failures = await drain();
        const [blocked] = await new AgentService().listOf(ada.labId, pipeline.id);

        expect(failures).toEqual([expect.objectContaining({ message: 'Runner::Offline' })]);
        expect((await FleetRun.findOneByOrFail({ pipelineId: pipeline.id })).state).toBe('starting');
        expect(blocked).toMatchObject({ status: 'blocked', task: expect.stringContaining('the machine is offline') });
        expect(asked).toEqual([]);

        runner = await connectRunner(url, workspaceFiles().answers);
        await sweep();

        expect(await drain()).toEqual([]);
        expect((await FleetRun.findOneByOrFail({ pipelineId: pipeline.id })).state).toBe('running');
        expect(asked.map((entry) => entry.agent)).toEqual(['Orchestrator']);
    });
});
