import AgentModel from '@/modules/agents/models/Agent';
import AgentService from '@/modules/agents/services/agents';
import { runnerUrl } from '@/modules/clusters/tests/support';
import AgentLoop from '@/modules/fleet/models/AgentLoop';
import AgentNote from '@/modules/fleet/models/AgentNote';
import { CommandResult, StartedRun, commandRunner } from '@/modules/fleet/services/commands';
import { releasePaperAgents } from '@/modules/fleet/services/paper-hold';
import { continueLoops } from '@/modules/fleet/services/runs';
import { commandWait } from '@/modules/fleet/services/tools/files';
import { Asked, Call, RESOLVED_DOI, connectRunner, jobsRunner, machineOf, scriptedGateway, startPipeline, workspaceFiles } from '@/modules/fleet/tests/support';
import DraftService from '@/modules/papers/services/drafts';
import PipelineModel from '@/modules/pipelines/models/Pipeline';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { StagePosition } from '@/modules/pipelines/services/stages';
import { Signed, aLab } from '@/modules/pipelines/tests/fixtures';
import ReviewService from '@/modules/reviews/services/reviews';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { AgentRole } from '@science/contracts/agents/domain';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { useApp } from '@tests/app';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const INSTALL = { title: 'Install LAMMPS', command: 'sudo apt-get install -y lammps', cwd: '.', timeoutMinutes: 30 };
const SIGN_OFF = { kind: 'paper', title: 'Sign off the paper', summary: 'The draft is whole.', claims: [{ text: 'Fault layers lose accuracy first.', evidence: 'Fig. 1', strength: 'strong' }], question: null, figure: null };
const FIGURE_ASK = { kind: 'figure', title: 'Does figure 1 go into the paper?', summary: 'Bulk and fault-layer accuracy at the full arXiv width.', claims: [], question: null };
const RESULTS = '\\section{Results}\n\n\\begin{figure}[t]\n    \\includegraphics[width=\\textwidth]{accuracy}\n    \\caption{Bulk accuracy hides the fault.}\n    \\label{fig:accuracy}\n\\end{figure}\n';
const INTRODUCTION = '\\section{Introduction}\n\\label{sec:introduction}\n\nClassifiers have been validated where validation is easiest.\nEach test counts atoms in a crystal without defects.\n';

const created = (role: AgentRole, name: string) => ({ calls: [{ name: 'create_agent', args: { role, name, lane: 'Work', brief: 'Do your part.', start: true } }] });

const TERMINAL_ID = '0193a4c2-7b1e-7c3d-9f00-4a5b6c7d8e01';
const INLINE_MS = commandWait.inlineMs;

const started = (result: CommandResult): StartedRun => ({ terminalId: TERMINAL_ID, ending: Promise.resolve(result) });

const toolHeardBy = async (pipelineId: string, name: string): Promise<string> => {
    const agent = await AgentModel.findOneByOrFail({ pipelineId, name });
    const { history } = await AgentLoop.findOneByOrFail({ agentId: agent.id });
    const said = history.findLast((message) => message.role === 'tool');

    return said?.content ?? '';
};

const toolSaidTo = (asked: Asked[], agent: string): string => asked.filter((entry) => entry.agent === agent).at(-1)?.messages.findLast((message) => message.role === 'tool')?.content ?? '';

describe('tools', () => {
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
        vi.restoreAllMocks();
    });

    const run = async (role: AgentRole, name: string, calls: Call[], stage: StagePosition = 'survey') => {
        const asked = scriptedGateway({ 'Orchestrator': [created(role, name)], [name]: [{ calls }] });
        const { files, answers } = workspaceFiles();
        const machine = await machineOf(ada.labId);
        runner = await connectRunner(url, answers);
        const drain = jobsRunner();
        const pipeline = await startPipeline(ada.labId, machine, {});
        await PipelineModel.update({ id: pipeline.id }, { stage });

        expect(await drain()).toEqual([]);

        return { asked, files, pipeline, drain };
    };

    it('resolves a paper from its DOI link in OpenAlex', async () => {
        const { asked } = await run('surveyor', 'Surveyor', [{ name: 'resolve_paper', args: { identifier: `https://doi.org/${RESOLVED_DOI}` } }]);

        expect(toolSaidTo(asked, 'Surveyor')).toBe([
            'Structure identification at high temperature',
            'Ada Lovelace, Emmy Noether',
            'Physical Review B, 2006',
            'DOI 10.1103/physrevb.73.054104, cited 412 times.',
            'An open copy is at https://arxiv.org/abs/cond-mat/0601001.',
            'Abstract: Classifiers tested near melting'
        ].join('\n'));
    });

    it('tells the agent when OpenAlex holds no work with the DOI', async () => {
        const { asked } = await run('citations', 'Citations', [{ name: 'resolve_paper', args: { identifier: 'doi:10.9999/none.000' } }], 'write');

        expect(toolSaidTo(asked, 'Citations')).toBe('OpenAlex holds no work with DOI 10.9999/none.000. The identifier is wrong or too new to be indexed, so search for the title with literature_search.');
    });

    it('tells the agent why a command could not start', async () => {
        vi.spyOn(commandRunner, 'startCommand').mockRejectedValue(RunnerErrors.Offline());
        const { asked } = await run('environment', 'Environment', [{ name: 'run_command', args: INSTALL }]);

        expect(toolSaidTo(asked, 'Environment')).toBe('run_command failed because the machine is offline (Runner::Offline).');
    });

    it('tells the agent when a command was stopped rather than exiting', async () => {
        vi.spyOn(commandRunner, 'startCommand').mockResolvedValue(started({ exitCode: null, end: 'timeout', tail: 'Step 140000' }));
        const { asked } = await run('environment', 'Environment', [{ name: 'run_command', args: INSTALL }]);

        expect(toolSaidTo(asked, 'Environment')).toBe('sudo apt-get install -y lammps was stopped at its time limit.\nStep 140000');
    });

    it('runs a command through the seam once it is pointed at a runner', async () => {
        const seam = vi.spyOn(commandRunner, 'startCommand').mockResolvedValue(started({ exitCode: 0, end: 'exit', tail: 'lammps is already the newest version' }));
        const { asked, pipeline } = await run('environment', 'Environment', [{ name: 'run_command', args: INSTALL }]);
        const workspaceId = (await new PipelineService().read(ada.labId, pipeline.id)).workspaceId;

        expect(seam).toHaveBeenCalledWith(ada.labId, expect.objectContaining({ workspaceId, pipelineId: pipeline.id, title: INSTALL.title, command: INSTALL.command, cwd: '.', timeoutMs: 1_800_000 }));
        expect(toolSaidTo(asked, 'Environment')).toBe('sudo apt-get install -y lammps exited with 0.\nlammps is already the newest version');
    });

    it('lets a long command run on and says the result will come as a message', async () => {
        commandWait.inlineMs = 0;
        const detach = vi.spyOn(commandRunner, 'detach').mockResolvedValue();
        vi.spyOn(commandRunner, 'startCommand').mockResolvedValue({ terminalId: TERMINAL_ID, ending: new Promise(() => undefined) });
        const { pipeline } = await run('environment', 'Environment', [{ name: 'run_command', args: INSTALL }]);
        commandWait.inlineMs = INLINE_MS;

        expect(detach).toHaveBeenCalledWith(TERMINAL_ID);
        expect(await toolHeardBy(pipeline.id, 'Environment')).toBe('sudo apt-get install -y lammps is still running after 0 minutes and carries on on the machine. You rest until it ends or someone writes to you, and its exit code and last lines reach you as a message then. Start every other run you need in the same answer as this one, since they all go on while you rest.');
    });

    it('follows a command the agent already has running instead of starting it twice', async () => {
        const detach = vi.spyOn(commandRunner, 'detach').mockResolvedValue();
        vi.spyOn(commandRunner, 'runningOf').mockResolvedValue({ terminalId: TERMINAL_ID, startedAt: new Date(Date.now() - 42 * 60_000) });
        const start = vi.spyOn(commandRunner, 'startCommand');
        const { pipeline } = await run('environment', 'Environment', [{ name: 'run_command', args: INSTALL }]);

        expect(start).not.toHaveBeenCalled();
        expect(detach).toHaveBeenCalledWith(TERMINAL_ID);
        expect(await toolHeardBy(pipeline.id, 'Environment')).toBe('sudo apt-get install -y lammps is already running in this workspace, started 42 minutes ago, so it was not started again. You rest until it ends or someone writes to you, and its exit code and last lines reach you as a message then.');
    });

    it('keeps the paper from the researcher while ready_check cannot run', async () => {
        vi.spyOn(commandRunner, 'runCommand').mockRejectedValue(RunnerErrors.Offline());
        const { asked, pipeline } = await run('writer', 'Writer', [{ name: 'ask_researcher', args: SIGN_OFF }], 'write');

        expect(toolSaidTo(asked, 'Writer')).toBe('The paper cannot reach the researcher yet, because ready_check has to pass first and it could not run: the machine is offline (Runner::Offline).\n\nThe paper cannot reach the researcher yet, because prose_lint has to pass first and it could not run: the machine is offline (Runner::Offline).\n\nThe paper cannot reach the researcher yet, because figkit has to pass first and it could not run: the machine is offline (Runner::Offline).');
        expect(await new ReviewService().listOf(ada.labId, pipeline.id)).toEqual([]);
    });

    it('sends the paper back when prose_lint fails, and asks the researcher once every gate passes', async () => {
        const seam = vi.spyOn(commandRunner, 'runCommand').mockResolvedValueOnce({ exitCode: 0, end: 'exit', tail: '' }).mockResolvedValueOnce({ exitCode: 1, end: 'exit', tail: 'FAIL colons 4.2 per 1,000 words' }).mockResolvedValueOnce({ exitCode: 0, end: 'exit', tail: '' });
        const first = await run('writer', 'Writer', [{ name: 'ask_researcher', args: SIGN_OFF }], 'write');

        expect(toolSaidTo(first.asked, 'Writer')).toBe('prose_lint failed, so the paper goes back to the fleet before it reaches the researcher.\nFAIL colons 4.2 per 1,000 words');

        runner?.close();
        seam.mockResolvedValue({ exitCode: 0, end: 'exit', tail: '' });
        ada = await aLab('grace@lab.test');
        const second = await run('writer', 'Writer', [{ name: 'ask_researcher', args: SIGN_OFF }], 'write');

        expect(seam.mock.calls.slice(3).map(([, call]) => call.title)).toEqual(['ready_check on the paper', 'prose_lint on the paper', 'figkit check on every figure']);
        expect(await new ReviewService().listOf(ada.labId, second.pipeline.id)).toEqual([expect.objectContaining({ kind: 'paper', state: 'waiting' })]);
        expect((await new PipelineService().read(ada.labId, second.pipeline.id)).status).toBe('review');
    });

    it('shows the figures agent the figure it asks to look at, once', async () => {
        const { asked, pipeline } = await run('figures', 'Figures', [{ name: 'write_file', args: { path: 'figures/strain.png', text: 'PNG' } }, { name: 'look_at', args: { path: 'figures/strain.png', page: 1 } }]);
        const looked = asked.filter((entry) => entry.agent === 'Figures').map((entry) => entry.messages.at(-1));
        const loop = await AgentLoop.findOneByOrFail({ pipelineId: pipeline.id, agentId: (await new AgentService().listOf(ada.labId, pipeline.id)).find((agent) => agent.name === 'Figures')?.id });

        expect(looked.at(-1)).toMatchObject({ role: 'user', content: 'These are the images you asked to look at.', pictures: [`data:text/plain; charset=utf-8;base64,${Buffer.from('PNG').toString('base64')}`] });
        expect(JSON.stringify(loop.history)).not.toContain('pictures');
    });

    it('holds the writer while the runs go on and starts it when the pipeline reaches write', async () => {
        const { asked, pipeline, drain } = await run('writer', 'Writer', [{ name: 'list_files', args: { folder: 'paper' } }], 'run');

        expect(asked.filter((entry) => entry.agent === 'Writer')).toEqual([]);

        await PipelineModel.update({ id: pipeline.id }, { stage: 'write' });
        await releasePaperAgents(pipeline.id);

        expect(await drain()).toEqual([]);
        expect(asked.find((entry) => entry.agent === 'Writer')?.messages.at(-1)?.content).toContain('The runs are done and the pipeline is now in the write stage');
    });

    it('leaves a held writer with an unread message asleep, so the sweep still sees an idle fleet', async () => {
        const { pipeline, drain } = await run('writer', 'Writer', [{ name: 'list_files', args: { folder: 'paper' } }], 'run');
        const writer = await AgentModel.findOneByOrFail({ pipelineId: pipeline.id, name: 'Writer' });
        await AgentNote.create({ agentId: writer.id, text: 'Draft the methods once the runs end.', isRead: false }).save();
        await continueLoops(pipeline.id);

        expect((await AgentLoop.findOneByOrFail({ agentId: writer.id })).state).toBe('idle');
        expect(await drain()).toEqual([]);
        expect(await AgentNote.existsBy({ agentId: writer.id, isRead: false })).toBe(true);
    });

    it('refuses to wait inside a command with sleep', async () => {
        const start = vi.spyOn(commandRunner, 'startCommand');
        const { asked } = await run('experimenter', 'Experimenter', [{ name: 'run_command', args: { ...INSTALL, command: 'sleep 600; tail -n 5 runs/T1/log.lammps' } }]);

        expect(start).not.toHaveBeenCalled();
        expect(toolSaidTo(asked, 'Experimenter')).toContain('Do not wait inside a command with sleep');
    });

    it('refuses to start a run in the background, where its end would reach no one', async () => {
        const start = vi.spyOn(commandRunner, 'startCommand');
        const { asked } = await run('experimenter', 'Experimenter', [
            { name: 'run_command', args: { ...INSTALL, command: 'for T in 300 500; do (setsid nohup python runs/c2.py $T > runs/c2_$T.out 2>&1 &); done' } },
            { name: 'run_command', args: { ...INSTALL, command: 'lmp -in in.lmp > log.txt 2>&1 &' } }
        ]);
        const said = (asked.filter((entry) => entry.agent === 'Experimenter').at(-1)?.messages ?? []).filter((message) => message.role === 'tool').map((message) => message.content);

        expect(start).not.toHaveBeenCalled();
        expect(said.filter((content) => String(content).startsWith('Do not start a run in the background'))).toHaveLength(2);
    });

    it('lets a command wait for the jobs it starts, and write a LAMMPS input whose lines go on with &', async () => {
        const start = vi.spyOn(commandRunner, 'startCommand');
        await run('experimenter', 'Experimenter', [
            { name: 'run_command', args: { ...INSTALL, command: 'for T in 300 500; do lmp -in in.$T > out.$T 2>&1 & done; wait' } },
            { name: 'run_command', args: { ...INSTALL, command: "cat > in.pot <<'EOF'\nif \"${pot} == jw\" then &\n  \"pair_style eam/fs\"\nEOF\nlmp -in in.pot" } }
        ]);

        expect(start).toHaveBeenCalledTimes(2);
    });

    it('writes the paper and refreshes the draft from a build', async () => {
        const { asked, files, pipeline } = await run('writer', 'Writer', [{ name: 'write_file', args: { path: 'paper/sections/introduction.tex', text: INTRODUCTION } }, { name: 'compile', args: {} }], 'write');
        const [draft] = await new DraftService().listOf(ada.labId, pipeline.id);

        expect(files.get('paper/sections/introduction.tex')).toBe(INTRODUCTION);
        expect(toolSaidTo(asked, 'Writer')).toBe('The paper built in 1.5 s: 2 pages and 39 words of prose.');
        expect(draft.sections.find((section) => section.heading === 'Introduction')?.paragraphs).toEqual([{ id: 'introduction-1', text: 'Classifiers have been validated where validation is easiest. Each test counts atoms in a crystal without defects.' }]);
        expect(draft.pages).toBe(2);
    });

    it('asks about the figure named by its label in the paper, and keeps the file the paper includes', async () => {
        const { pipeline } = await run('figures', 'Figures', [
            { name: 'write_file', args: { path: 'paper/sections/results.tex', text: RESULTS } },
            { name: 'write_file', args: { path: 'paper/figures/accuracy.pdf', text: '%PDF-1.5' } },
            { name: 'compile', args: {} },
            { name: 'ask_researcher', args: { ...FIGURE_ASK, figure: 'fig:accuracy' } }
        ]);
        const [draft] = await new DraftService().listOf(ada.labId, pipeline.id);

        expect(draft.figures).toEqual([{ id: 'fig:accuracy', label: 'Figure 1', caption: 'Bulk accuracy hides the fault.', path: 'paper/figures/accuracy.pdf' }]);
        expect(await new ReviewService().listOf(ada.labId, pipeline.id)).toEqual([expect.objectContaining({ kind: 'figure', state: 'waiting', figure: 'paper/figures/accuracy.pdf' })]);
    });

    it('asks about a figure named by its file before the paper includes it', async () => {
        const { pipeline } = await run('figures', 'Figures', [
            { name: 'write_file', args: { path: 'figures/fig2.pdf', text: '%PDF-1.5' } },
            { name: 'ask_researcher', args: { ...FIGURE_ASK, figure: './figures/fig2.pdf' } }
        ]);

        expect(await new ReviewService().listOf(ada.labId, pipeline.id)).toEqual([expect.objectContaining({ kind: 'figure', figure: 'figures/fig2.pdf' })]);
    });

    it('asks the agent to name a figure the workspace holds before it opens the review', async () => {
        const { asked, pipeline } = await run('figures', 'Figures', [
            { name: 'write_file', args: { path: 'figures/fig2.py', text: 'print(2)' } },
            { name: 'ask_researcher', args: { ...FIGURE_ASK, figure: 'figures/fig2.py' } },
            { name: 'ask_researcher', args: { ...FIGURE_ASK, figure: 'figures/fig3.pdf' } },
            { name: 'ask_researcher', args: { ...FIGURE_ASK, figure: null } }
        ]);
        const said = asked.filter((entry) => entry.agent === 'Figures').at(-1)?.messages.filter((message) => message.role === 'tool').slice(-3).map((message) => message.content);
        const unnamed = 'Name the figure in figure, by its \\label in the paper or by its file in the workspace, a PDF, PNG, JPG or SVG such as figures/fig1.pdf, and ask again.';

        expect(said).toEqual([unnamed, unnamed, unnamed]);
        expect(await new ReviewService().listOf(ada.labId, pipeline.id)).toEqual([]);
    });
});
