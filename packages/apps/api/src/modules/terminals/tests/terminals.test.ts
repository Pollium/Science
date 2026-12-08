import UsageEvent from '@/modules/analytics/models/UsageEvent';
import { clusterOf, fakeRunner, runnerUrl, signIn, SignedIn } from '@/modules/clusters/tests/support';
import Terminal from '@/modules/terminals/models/Terminal';
import TerminalLine from '@/modules/terminals/models/TerminalLine';
import { runnerExecs } from '@/modules/clusters/services/runner-execs';
import { runnerHub } from '@/modules/clusters/services/runner-hub';
import { CommandEnded, runCommand } from '@/modules/terminals/services/run-command';
import Workspace from '@/modules/workspaces/models/Workspace';
import { useApp } from '@tests/app';
import { eventBus } from '@pollium/readable/events/EventBus';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { expectError, request } from '@pollium/readable/testing/request';
import { ExecSpec, ExecTarget } from '@science/contracts/runner/domain';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { runnerGateway } from '@science/contracts/runner/routes';
import { RunCommand, Terminal as TerminalView } from '@science/contracts/terminals/domain';
import { terminalGateway, terminalRoutes } from '@science/contracts/terminals/routes';
import typia from 'typia';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

type Script = (spec: ExecSpec, runner: GatewayClient) => void;

const CREDENTIAL = 'scr_terminals-runner';
const PIPELINE_ID = '0193a4c2-7b1e-7c3d-9f00-4a5b6c7d8e9f';
const AGENT_ID = '0193a4c2-7b1e-7c3d-9f00-4a5b6c7d8ea0';
const DIRECTORY = '/srv/science/ptm-thermal';
const HOUR_MS = 3_600_000;
const BURSTS = 5;
const BURST_LINES = 600;
const BURST_GAP_MS = 150;

const isSpec = typia.createIs<ExecSpec>();
const isTarget = typia.createIs<ExecTarget>();

const say = (runner: GatewayClient, execId: string, stream: 'stdout' | 'stderr', text: string) => {
    runner.send('exec.output', { execId, stream }, { bytes: new TextEncoder().encode(text) });
};

const exit = (runner: GatewayClient, execId: string, exitCode: number | null, cause: string) => {
    runner.send('exec.exit', { execId, exitCode, cause });
};

const tokenOf = (signedIn: SignedIn): string => signedIn.headers.authorization.replace('Bearer ', '');

describe('terminals', () => {
    const ctx = useApp();
    const clients: GatewayClient[] = [];
    let url = '';

    beforeAll(async () => {
        url = await runnerUrl(ctx.app);
    });

    afterEach(() => {
        for(const client of clients.splice(0)) client.close();
    });

    const setUp = async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const grace = await signIn(ctx.app, 'grace@lab.test');
        const cluster = await clusterOf(ada.labId, CREDENTIAL);
        const workspace = await Workspace.create({ labId: ada.labId, pipelineId: PIPELINE_ID, clusterId: cluster.id, image: 'science-workspace:dev', path: DIRECTORY, editorUrl: '', cpuLimit: 8, memoryGb: 16, tools: [] }).save();
        const command: RunCommand = { workspaceId: workspace.id, pipelineId: PIPELINE_ID, agentId: AGENT_ID, title: 'LAMMPS at 0.85 Tm', command: 'mpirun -np 8 lmp -in slab.in', cwd: '/workspace/runs/T1128', env: { OMP_NUM_THREADS: '1' }, timeoutMs: HOUR_MS };

        return { ada, grace, workspace, command };
    };

    const runnerPlaying = async (script: Script): Promise<ExecSpec[]> => {
        const started: ExecSpec[] = [];
        const runner = await fakeRunner(url, CREDENTIAL, {});
        clients.push(runner);
        runner.answer('exec.start', (data: unknown) => {
            if(!isSpec(data)) throw new Error('not an exec spec');
            started.push(data);
            script(data, runner);

            return { execId: data.execId, container: `science-terminals-${data.workspaceId}` };
        });

        return started;
    };

    const watcher = async (signedIn: SignedIn, pipelineId: string): Promise<unknown[]> => {
        const frames: unknown[] = [];
        const client = new GatewayClient(url.replace(runnerGateway.channel, terminalGateway.channel), { token: tokenOf(signedIn) });
        clients.push(client);
        for(const type of ['terminal.opened', 'terminal.lines', 'terminal.ended']) client.on(type, (data) => frames.push({ type, data }));
        await client.request('terminals.watch', { pipelineId });

        return frames;
    };

    it('runs a command given a folder from the workspace root inside the container\'s workspace', async () => {
        const { ada, command } = await setUp();
        const started = await runnerPlaying((spec, runner) => exit(runner, spec.execId, 0, 'exit'));
        await runCommand(ada.labId, { ...command, cwd: '.' });
        await runCommand(ada.labId, { ...command, cwd: 'runs/T1128' });

        expect(started.map((spec) => spec.cwd)).toEqual(['/workspace', '/workspace/runs/T1128']);
    });

    it('runs a command on the workspace\'s machine and resolves with its exit and the tail of its output', async () => {
        const { ada, workspace, command } = await setUp();
        const started = await runnerPlaying((spec, runner) => {
            say(runner, spec.execId, 'stdout', 'LAMMPS (29 Aug 2024)\n   Step   Temp\n');
            say(runner, spec.execId, 'stderr', 'WARNING: Using a manybody potential with bonds\n');
            say(runner, spec.execId, 'stdout', '  690000   1128.4');
            exit(runner, spec.execId, 0, 'exit');
        });
        const result = await runCommand(ada.labId, command);

        expect(started).toEqual([{ workspaceId: workspace.id, directory: DIRECTORY, image: 'science-workspace:dev', cpuLimit: 8, memoryGb: 16, execId: result.terminalId, command: command.command, cwd: command.cwd, env: command.env, timeoutMs: HOUR_MS }]);
        expect(result).toEqual({
            terminalId: result.terminalId,
            exitCode: 0,
            end: 'exit',
            output: 'LAMMPS (29 Aug 2024)\n   Step   Temp\nWARNING: Using a manybody potential with bonds\n  690000   1128.4\nProcess exited with code 0'
        });
        const read = (await request(ctx.app, terminalRoutes.read, { headers: ada.headers, params: { id: result.terminalId } })).data();
        expect(read).toMatchObject({ pipelineId: PIPELINE_ID, agentId: AGENT_ID, title: 'LAMMPS at 0.85 Tm', cwd: '/workspace/runs/T1128', state: 'finished', exitCode: 0 });
        expect(read.lines.map((line) => line.tone)).toEqual(['plain', 'plain', 'warn', 'plain', 'muted']);
        expect(await UsageEvent.countBy({ labId: ada.labId, metric: 'compute', pipelineId: PIPELINE_ID })).toBe(1);
    });

    it('streams a pipeline\'s terminals to the lab watching it, and to nobody else', async () => {
        const { ada, grace, command } = await setUp();
        await runnerPlaying((spec, runner) => {
            say(runner, spec.execId, 'stdout', 'snapshot 212/400  ptm 0.912\n');
            exit(runner, spec.execId, 1, 'exit');
        });
        const watched = await watcher(ada, PIPELINE_ID);
        const elsewhere = await watcher(grace, PIPELINE_ID);
        const result = await runCommand(ada.labId, command);

        await vi.waitFor(() => expect(watched.at(-1)).toEqual({ type: 'terminal.ended', data: { id: result.terminalId, pipelineId: PIPELINE_ID, state: 'failed', exitCode: 1 } }));
        expect(watched[0]).toMatchObject({ type: 'terminal.opened', data: { id: result.terminalId, state: 'running', lines: [] } });
        expect(watched.slice(1, -1)).toEqual([{ type: 'terminal.lines', data: { id: result.terminalId, pipelineId: PIPELINE_ID, lines: [{ text: 'snapshot 212/400  ptm 0.912', tone: 'plain' }, { text: 'Process exited with code 1', tone: 'muted' }] } }]);
        expect(elsewhere).toEqual([]);
    });

    it('lists a pipeline\'s terminals with their output to its own lab only', async () => {
        const { ada, grace, command } = await setUp();
        await runnerPlaying((spec, runner) => {
            say(runner, spec.execId, 'stdout', 'Wrote figures/fig1.pdf\n');
            exit(runner, spec.execId, 0, 'exit');
        });
        const result = await runCommand(ada.labId, command);
        const listed = (await request(ctx.app, terminalRoutes.list, { headers: ada.headers, params: { id: PIPELINE_ID } })).data();
        const params = { id: result.terminalId };

        expect(listed.map((terminal: TerminalView) => [terminal.id, terminal.lines.map((line) => line.text)])).toEqual([[result.terminalId, ['Wrote figures/fig1.pdf', 'Process exited with code 0']]]);
        expect((await request(ctx.app, terminalRoutes.list, { headers: grace.headers, params: { id: PIPELINE_ID } })).data()).toEqual([]);
        expectError(await request(ctx.app, terminalRoutes.read, { headers: grace.headers, params }), 404, 'Terminal::NotFound');
        expectError(await request(ctx.app, terminalRoutes.kill, { headers: grace.headers, params }), 404, 'Terminal::NotFound');
        expectError(await request(ctx.app, terminalRoutes.list, { params: { id: PIPELINE_ID } }), 401, 'Auth::Unauthorized');
        expectError(await request(ctx.app, terminalRoutes.read, { params }), 401, 'Auth::Unauthorized');
        expectError(await request(ctx.app, terminalRoutes.kill, { params }), 401, 'Auth::Unauthorized');
    });

    it('kills a running command through the runner', async () => {
        const { ada, command } = await setUp();
        const runner = await fakeRunner(url, CREDENTIAL, {});
        clients.push(runner);
        const killed: unknown[] = [];
        runner.answer('exec.start', (data: unknown) => isSpec(data) ? { execId: data.execId, container: 'science-terminals-w' } : null);
        runner.answer('exec.kill', (data: unknown) => {
            if(!isTarget(data)) throw new Error('not an exec target');
            killed.push(data);
            exit(runner, data.execId, 143, 'killed');

            return { execId: data.execId };
        });
        const running = runCommand(ada.labId, command);
        const terminal = await vi.waitFor(async () => Terminal.findOneByOrFail({ labId: ada.labId }));
        const answered = await request(ctx.app, terminalRoutes.kill, { headers: ada.headers, params: { id: terminal.id } });
        const result = await running;

        expect(answered.status).toBe(200);
        expect(killed).toEqual([{ execId: terminal.id }]);
        expect(result).toMatchObject({ exitCode: 143, end: 'killed', output: 'Stopped' });
        expect((await Terminal.findOneByOrFail({ id: terminal.id })).state).toBe('failed');
    });

    it('closes a terminal the machine no longer runs when it is killed', async () => {
        const { ada, workspace } = await setUp();
        const stale = await Terminal.create({ labId: ada.labId, workspaceId: workspace.id, pipelineId: PIPELINE_ID, agentId: AGENT_ID, title: 'LAMMPS at 0.90 Tm', cwd: '/workspace', command: 'lmp', state: 'running', exitCode: null, startedAt: new Date() }).save();
        await TerminalLine.insert([TerminalLine.create({ terminalId: stale.id, seq: 0, text: 'Step Temp', tone: 'muted' })]);
        const runner = await fakeRunner(url, CREDENTIAL, {
            'exec.kill': () => {
                throw RunnerErrors.ExecMissing();
            }
        });
        clients.push(runner);
        const killed = (await request(ctx.app, terminalRoutes.kill, { headers: ada.headers, params: { id: stale.id } })).data();

        expect(killed.state).toBe('failed');
        expect(killed.lines).toEqual([{ text: 'Step Temp', tone: 'muted' }, { text: 'Stopped', tone: 'muted' }]);
    });

    it('ends a command whose machine stays offline past the grace', async () => {
        const { ada, command } = await setUp();
        await runnerPlaying((spec, runner) => {
            say(runner, spec.execId, 'stdout', 'Loaded 400 snapshots\n');
            setTimeout(() => runner.close(), 0);
        });
        const running = runCommand(ada.labId, command);
        await vi.waitFor(async () => {
            const [terminal] = await Terminal.findBy({ labId: ada.labId });
            expect(terminal).toBeDefined();
            expect(runnerHub.isConnected((await Workspace.findOneByOrFail({ id: command.workspaceId })).clusterId)).toBe(false);
        });
        runnerExecs.endOrphans(0);
        const result = await running;

        expect(result).toMatchObject({ exitCode: null, end: 'offline', output: 'Loaded 400 snapshots\nThe machine went offline and stopped the command' });
        expect((await Terminal.findOneByOrFail({ id: result.terminalId })).state).toBe('failed');
    });

    it('keeps following a command across a reconnect and takes the exit the runner kept for it', async () => {
        const { ada, command } = await setUp();
        let execId = '';
        await runnerPlaying((spec, runner) => {
            execId = spec.execId;
            say(runner, spec.execId, 'stdout', 'Step 1000\n');
            setTimeout(() => runner.close(), 0);
        });
        const running = runCommand(ada.labId, command);
        await vi.waitFor(() => expect(execId).not.toBe(''));
        await vi.waitFor(async () => expect(runnerHub.isConnected((await Workspace.findOneByOrFail({ id: command.workspaceId })).clusterId)).toBe(false));
        const back = await fakeRunner(url, CREDENTIAL, {});
        clients.push(back);
        back.send('exec.running', { execIds: [], ended: [{ execId, exitCode: 0, cause: 'exit' }] });
        const result = await running;

        expect(result).toMatchObject({ exitCode: 0, end: 'exit' });
        expect((await Terminal.findOneByOrFail({ id: result.terminalId })).state).toBe('finished');
    });

    it('adopts a command the machine still runs after the api restarted, and reports its end', async () => {
        const { ada, workspace, command } = await setUp();
        const terminal = await Terminal.create({ labId: ada.labId, workspaceId: workspace.id, pipelineId: PIPELINE_ID, agentId: AGENT_ID, title: command.title, cwd: command.cwd, command: command.command, state: 'running', exitCode: null, isDetached: false, startedAt: new Date() }).save();
        const gone = await Terminal.create({ labId: ada.labId, workspaceId: workspace.id, pipelineId: PIPELINE_ID, agentId: AGENT_ID, title: 'Old run', cwd: command.cwd, command: 'lmp -in old.in', state: 'running', exitCode: null, isDetached: false, startedAt: new Date() }).save();
        const heard = new Promise<CommandEnded>((done) => eventBus.on('command.ended', done));
        const runner = await fakeRunner(url, CREDENTIAL, {});
        clients.push(runner);
        runner.send('exec.running', { execIds: [terminal.id], ended: [] });
        await vi.waitFor(() => expect(runnerExecs.isWatching(terminal.id)).toBe(true));
        say(runner, terminal.id, 'stdout', 'Step 2000\n');
        exit(runner, terminal.id, 0, 'exit');
        const ended = await heard;

        expect(ended).toMatchObject({ terminalId: terminal.id, exitCode: 0, end: 'exit', isDetached: true, output: expect.stringContaining('Step 2000') });
        expect((await Terminal.findOneByOrFail({ id: terminal.id })).state).toBe('finished');
        expect((await Terminal.findOneByOrFail({ id: gone.id })).state).toBe('failed');
    });

    it('fails the terminal and the call when the machine cannot start the command', async () => {
        const { ada, command } = await setUp();

        await expect(runCommand(ada.labId, command)).rejects.toMatchObject({ message: 'Runner::Offline' });
        const [terminal] = await Terminal.findBy({ labId: ada.labId });
        const lines = await TerminalLine.findBy({ terminalId: terminal?.id });
        expect(terminal?.state).toBe('failed');
        expect(lines.map((line) => [line.text, line.tone])).toEqual([['The machine could not start the command (Runner::Offline)', 'error']]);
    });

    it('keeps the newest lines of a long run', async () => {
        const { ada, command } = await setUp();
        await runnerPlaying((spec, runner) => {
            for(let burst = 0; burst < BURSTS; burst++){
                setTimeout(() => say(runner, spec.execId, 'stdout', Array.from({ length: BURST_LINES }, (_, row) => `row ${burst * BURST_LINES + row}\n`).join('')), burst * BURST_GAP_MS);
            }
            setTimeout(() => exit(runner, spec.execId, 0, 'exit'), BURSTS * BURST_GAP_MS);
        });
        const result = await runCommand(ada.labId, command);
        const read = (await request(ctx.app, terminalRoutes.read, { headers: ada.headers, params: { id: result.terminalId } })).data();

        expect(read.lines).toHaveLength(BURST_LINES);
        expect(read.lines[0]?.text).toBe(`row ${BURSTS * BURST_LINES - BURST_LINES + 1}`);
        expect(read.lines.at(-1)?.text).toBe('Process exited with code 0');
        expect(await TerminalLine.countBy({ terminalId: result.terminalId })).toBeLessThanOrEqual(2 * BURST_LINES);
    });
});
