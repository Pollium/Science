import AgentMessage from '@/modules/agents/models/AgentMessage';
import AgentService from '@/modules/agents/services/agents';
import AgentLoop from '@/modules/fleet/models/AgentLoop';
import FleetRun from '@/modules/fleet/models/FleetRun';
import { sweep } from '@/modules/fleet/services/sweep';
import { DEFAULT_TOKENS, connectRunner, machineOf, jobsRunner, scriptedGateway, startPipeline, workspaceFiles } from '@/modules/fleet/tests/support';
import { runnerUrl } from '@/modules/clusters/tests/support';
import DraftService from '@/modules/papers/services/drafts';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { Signed, aLab } from '@/modules/pipelines/tests/fixtures';
import ProjectFile from '@/modules/projects/models/ProjectFile';
import ProjectService from '@/modules/projects/services/projects';
import { REVTEX_MAIN, text, zipOf } from '@/modules/projects/tests/archives';
import TaskService from '@/modules/tasks/services/tasks';
import Workspace from '@/modules/workspaces/models/Workspace';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { RESEARCHER } from '@science/contracts/agents/domain';
import { useApp } from '@tests/app';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const PLAN = [
    { name: 'create_agent', args: { role: 'surveyor', name: 'Surveyor 1', lane: 'Literature', brief: 'Read the seed papers on classifier validation.', start: true } },
    { name: 'create_agent', args: { role: 'surveyor', name: 'Surveyor 2', lane: 'Literature', brief: 'Follow citations forward from Larsen et al. (2016).', start: true } },
    { name: 'create_agent', args: { role: 'novelty', name: 'Novelty', lane: 'Question', brief: 'Build the dossier once candidates arrive.', start: false } },
    { name: 'add_task', args: { title: 'Read the two seed papers', owner: 'Surveyor 1' } },
    { name: 'add_task', args: { title: 'Check whether the gap is open', owner: null } }
];

const FIGURE = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x0a, 0x00, 0xff, 0x10]);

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

    it('provisions a revision from the researcher\'s own project instead of a template', async () => {
        const asked = scriptedGateway({ 'Orchestrator': [{ text: 'Reading the manuscript first.' }] });
        const { files, written, answers } = workspaceFiles();
        const machine = await machineOf(ada.labId);
        const archive = zipOf({ 'wre/manuscript/ms.tex': text(REVTEX_MAIN), 'wre/manuscript/sections/results.tex': text('Rhenium moves with interstitials.'), 'wre/figures/fig3.pdf': FIGURE });
        const upload = await new ProjectService().upload(ada.labId, { filename: 'wre.zip', buffer: Buffer.from(archive) });
        runner = await connectRunner(url, answers);
        const drain = jobsRunner();
        const pipeline = await startPipeline(ada.labId, machine, { kind: 'revision', title: 'Rhenium in cascades', seeds: [], templateId: null, projectId: upload.id });

        expect(await drain()).toEqual([]);
        const brief = asked[0].messages.at(-1)?.content ?? '';

        expect([...written.keys()].filter((path) => !path.startsWith('craft/')).sort()).toEqual(['figures/fig3.pdf', 'paper/latexmkrc', 'paper/main.tex', 'paper/sections/results.tex']);
        expect([...written.get('figures/fig3.pdf') ?? []]).toEqual([...FIGURE]);
        expect(files.get('paper/main.tex')).toBe(REVTEX_MAIN);
        expect(files.get('paper/latexmkrc')).toContain("$out_dir = 'build';");
        expect([...files.keys()]).toEqual(expect.arrayContaining(['craft/prose_lint.py', 'craft/figkit.py']));
        expect(brief).toContain('Its main file manuscript/ms.tex is now paper/main.tex');
        expect(brief).toContain('the REVTeX 4.2 template');
        expect(await AgentMessage.countBy({ pipelineId: pipeline.id, toId: RESEARCHER })).toBe(0);
        expect(await ProjectFile.countBy({ importId: upload.id })).toBe(0);
        expect((await FleetRun.findOneByOrFail({ pipelineId: pipeline.id })).state).toBe('running');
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
