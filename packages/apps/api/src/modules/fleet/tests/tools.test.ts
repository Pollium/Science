import { runnerUrl } from '@/modules/clusters/tests/support';
import { commandRunner } from '@/modules/fleet/services/commands';
import { Asked, Call, connectRunner, jobsRunner, machineOf, scriptedGateway, startPipeline, workspaceFiles } from '@/modules/fleet/tests/support';
import DraftService from '@/modules/papers/services/drafts';
import PipelineService from '@/modules/pipelines/services/pipelines';
import { Signed, aLab } from '@/modules/pipelines/tests/fixtures';
import ReviewService from '@/modules/reviews/services/reviews';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { AgentRole } from '@science/contracts/agents/domain';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { useApp } from '@tests/app';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const INSTALL = { title: 'Install LAMMPS', command: 'sudo apt-get install -y lammps', cwd: '.', timeoutMinutes: 30 };
const SIGN_OFF = { kind: 'paper', title: 'Sign off the paper', summary: 'The draft is whole.', claims: [{ text: 'Fault layers lose accuracy first.', evidence: 'Fig. 1', strength: 'strong' }], question: null };
const INTRODUCTION = '\\section{Introduction}\n\\label{sec:introduction}\n\nClassifiers have been validated where validation is easiest.\nEach test counts atoms in a crystal without defects.\n';

const created = (role: AgentRole, name: string) => ({ calls: [{ name: 'create_agent', args: { role, name, lane: 'Work', brief: 'Do your part.', start: true } }] });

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

    const run = async (role: AgentRole, name: string, calls: Call[]) => {
        const asked = scriptedGateway({ 'Orchestrator': [created(role, name)], [name]: [{ calls }] });
        const { files, answers } = workspaceFiles();
        const machine = await machineOf(ada.labId);
        runner = await connectRunner(url, answers);
        const drain = jobsRunner();
        const pipeline = await startPipeline(ada.labId, machine, {});

        expect(await drain()).toEqual([]);

        return { asked, files, pipeline };
    };

    it('tells the agent why a command could not start', async () => {
        vi.spyOn(commandRunner, 'runCommand').mockRejectedValue(RunnerErrors.Offline());
        const { asked } = await run('environment', 'Environment', [{ name: 'run_command', args: INSTALL }]);

        expect(toolSaidTo(asked, 'Environment')).toBe('run_command failed because the machine is offline (Runner::Offline).');
    });

    it('tells the agent when a command was stopped rather than exiting', async () => {
        vi.spyOn(commandRunner, 'runCommand').mockResolvedValue({ exitCode: null, end: 'timeout', tail: 'Step 140000' });
        const { asked } = await run('environment', 'Environment', [{ name: 'run_command', args: INSTALL }]);

        expect(toolSaidTo(asked, 'Environment')).toBe('sudo apt-get install -y lammps was stopped at its time limit.\nStep 140000');
    });

    it('runs a command through the seam once it is pointed at a runner', async () => {
        const seam = vi.spyOn(commandRunner, 'runCommand').mockResolvedValue({ exitCode: 0, end: 'exit', tail: 'lammps is already the newest version' });
        const { asked, pipeline } = await run('environment', 'Environment', [{ name: 'run_command', args: INSTALL }]);
        const workspaceId = (await new PipelineService().read(ada.labId, pipeline.id)).workspaceId;

        expect(seam).toHaveBeenCalledWith(ada.labId, expect.objectContaining({ workspaceId, pipelineId: pipeline.id, title: INSTALL.title, command: INSTALL.command, cwd: '.', timeoutMs: 1_800_000 }));
        expect(toolSaidTo(asked, 'Environment')).toBe('sudo apt-get install -y lammps exited with 0.\nlammps is already the newest version');
    });

    it('keeps the paper from the researcher while prose_lint cannot run', async () => {
        vi.spyOn(commandRunner, 'runCommand').mockRejectedValue(RunnerErrors.Offline());
        const { asked, pipeline } = await run('writer', 'Writer', [{ name: 'ask_researcher', args: SIGN_OFF }]);

        expect(toolSaidTo(asked, 'Writer')).toBe('The paper cannot reach the researcher yet, because prose_lint has to pass first and it could not run: the machine is offline (Runner::Offline).');
        expect(await new ReviewService().listOf(ada.labId, pipeline.id)).toEqual([]);
    });

    it('sends the paper back when prose_lint fails, and asks the researcher once every gate passes', async () => {
        const seam = vi.spyOn(commandRunner, 'runCommand').mockResolvedValueOnce({ exitCode: 1, end: 'exit', tail: 'FAIL colons 4.2 per 1,000 words' });
        const first = await run('writer', 'Writer', [{ name: 'ask_researcher', args: SIGN_OFF }]);

        expect(toolSaidTo(first.asked, 'Writer')).toBe('prose_lint failed, so the paper goes back to the fleet before it reaches the researcher.\nFAIL colons 4.2 per 1,000 words');

        runner?.close();
        seam.mockResolvedValue({ exitCode: 0, end: 'exit', tail: '' });
        ada = await aLab('grace@lab.test');
        const second = await run('writer', 'Writer', [{ name: 'ask_researcher', args: SIGN_OFF }]);

        expect(seam.mock.calls.slice(1).map(([, call]) => call.title)).toEqual(['prose_lint on the paper', 'figkit check on every figure']);
        expect(await new ReviewService().listOf(ada.labId, second.pipeline.id)).toEqual([expect.objectContaining({ kind: 'paper', state: 'waiting' })]);
        expect((await new PipelineService().read(ada.labId, second.pipeline.id)).status).toBe('review');
    });

    it('writes the paper and refreshes the draft from a build', async () => {
        const { asked, files, pipeline } = await run('writer', 'Writer', [{ name: 'write_file', args: { path: 'paper/sections/introduction.tex', text: INTRODUCTION } }, { name: 'compile', args: {} }]);
        const [draft] = await new DraftService().listOf(ada.labId, pipeline.id);

        expect(files.get('paper/sections/introduction.tex')).toBe(INTRODUCTION);
        expect(toolSaidTo(asked, 'Writer')).toBe('The paper built in 1.5 s: 2 pages and 39 words of prose.');
        expect(draft.sections.find((section) => section.heading === 'Introduction')?.paragraphs).toEqual([{ id: 'introduction-1', text: 'Classifiers have been validated where validation is easiest. Each test counts atoms in a crystal without defects.' }]);
        expect(draft.pages).toBe(2);
    });
});
