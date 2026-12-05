import { Containers } from '@/containers';
import { Execs, MAX_OUTPUT_BYTES } from '@/exec';
import { ran } from '@/process';
import { Push } from '@/push';
import { detectRuntime } from '@/runtime';
import { Tunnels } from '@/tunnels';
import { ExecExit, ExecOutput, ExecSpec, TunnelData, TunnelTarget, WorkspaceContainer } from '@science/contracts/runner/domain';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import typia from 'typia';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

interface Heard{
    push: Push;
    output: (execId: string, stream: 'stdout' | 'stderr') => string;
    sent: (execId: string) => number;
    exitOf: (execId: string) => ExecExit | undefined;
    tunnelBytes: (tunnelId: string) => string;
    isClosed: (tunnelId: string) => boolean;
}

const IMAGE = 'science-workspace:dev';
const PREFIX = 'science-terminals-test-';
const MINUTE_MS = 60_000;
const SPEC_LIMITS = { image: IMAGE, cpuLimit: 1, memoryGb: 1 };

const runtime = await detectRuntime();
const hasImage = runtime !== null && (await ran(runtime.command, ['image', 'inspect', IMAGE])).isOk;

const isOutput = typia.createIs<ExecOutput>();
const isExit = typia.createIs<ExecExit>();
const isData = typia.createIs<TunnelData>();
const isTarget = typia.createIs<TunnelTarget>();

const heard = (): Heard => {
    const outputs: ExecOutput[] = [];
    const exits: ExecExit[] = [];
    const data: TunnelData[] = [];
    const closes: TunnelTarget[] = [];
    const push: Push = (type, frame) => {
        if(type === 'exec.output' && isOutput(frame)) outputs.push(frame);
        if(type === 'exec.exit' && isExit(frame)) exits.push(frame);
        if(type === 'tunnel.data' && isData(frame)) data.push(frame);
        if(type === 'tunnel.close' && isTarget(frame)) closes.push(frame);
    };
    const decode = (chunks: Uint8Array[]): string => Buffer.concat(chunks).toString('utf8');

    return {
        push,
        output: (execId, stream) => decode(outputs.filter((frame) => frame.execId === execId && frame.stream === stream).map((frame) => frame.bytes)),
        sent: (execId) => outputs.filter((frame) => frame.execId === execId).reduce((sum, frame) => sum + frame.bytes.length, 0),
        exitOf: (execId) => exits.find((frame) => frame.execId === execId),
        tunnelBytes: (tunnelId) => decode(data.filter((frame) => frame.tunnelId === tunnelId).map((frame) => frame.bytes)),
        isClosed: (tunnelId) => closes.some((frame) => frame.tunnelId === tunnelId)
    };
};

describe('exec without a container runtime', () => {
    const spec: ExecSpec = { execId: 'exec-none', workspaceId: 'none', directory: tmpdir(), ...SPEC_LIMITS, command: 'true', cwd: '/workspace', env: {}, timeoutMs: MINUTE_MS };
    const container: WorkspaceContainer = { name: `${PREFIX}none`, state: 'running' };

    it('refuses to run, to kill an unknown command and to open a tunnel', async () => {
        const execs = new Execs(null, heard().push);

        expect(() => execs.start(spec, container)).toThrow('Runner::NoRuntime');
        await expect(execs.kill({ execId: 'exec-none' })).rejects.toThrow('Runner::ExecMissing');
        expect(() => new Tunnels(null, heard().push).open({ workspaceId: 'none', tunnelId: 't' }, container.name)).toThrow('Runner::NoRuntime');
    });
});

describe.runIf(hasImage)('commands in the workspace container', () => {
    const workspaceId = `exec-${process.pid}`;
    const containers = new Containers(runtime, PREFIX);
    let directory = '';
    let container: WorkspaceContainer = { name: '', state: 'stopped' };

    beforeAll(async () => {
        directory = await mkdtemp(join(tmpdir(), PREFIX));
        container = await containers.start({ workspaceId, directory, ...SPEC_LIMITS }, directory);
    });

    afterAll(async () => {
        if(runtime !== null) await ran(runtime.command, ['rm', '-f', container.name]);
        await rm(directory, { recursive: true, force: true });
    });

    const specOf = (execId: string, command: string, timeoutMs = MINUTE_MS): ExecSpec => ({ execId, workspaceId, directory, ...SPEC_LIMITS, command, cwd: '/tmp', env: { SAMPLE_RUN: 'T1128' }, timeoutMs });

    it('streams stdout and stderr apart and ends with the exit code', async () => {
        const frames = heard();
        const started = new Execs(runtime, frames.push).start(specOf('exec-streams', 'pwd; echo "run $SAMPLE_RUN"; echo lost >&2; exit 3'), container);

        expect(started).toEqual({ execId: 'exec-streams', container: container.name });
        await vi.waitFor(() => expect(frames.exitOf('exec-streams')).toEqual({ execId: 'exec-streams', exitCode: 3, cause: 'exit' }), { timeout: 20_000 });
        expect(frames.output('exec-streams', 'stdout')).toBe('/tmp\nrun T1128\n');
        expect(frames.output('exec-streams', 'stderr')).toBe('lost\n');
    });

    it('stops the whole process group at the time limit', async () => {
        const frames = heard();
        new Execs(runtime, frames.push).start(specOf('exec-timeout', 'sleep 300 & sleep 300; echo never', 1_500), container);

        await vi.waitFor(() => expect(frames.exitOf('exec-timeout')?.cause).toBe('timeout'), { timeout: 20_000 });
        const left = runtime === null ? '' : (await ran(runtime.command, ['exec', container.name, 'pgrep', '-c', 'sleep'])).stdout.trim();
        expect(frames.output('exec-timeout', 'stdout')).toBe('');
        expect(left).toBe('0');
    });

    it('kills a running command when asked', async () => {
        const frames = heard();
        const execs = new Execs(runtime, frames.push);
        execs.start(specOf('exec-kill', 'echo ready; sleep 300'), container);
        await vi.waitFor(() => expect(frames.output('exec-kill', 'stdout')).toBe('ready\n'), { timeout: 20_000 });

        expect(await execs.kill({ execId: 'exec-kill' })).toEqual({ execId: 'exec-kill' });
        await vi.waitFor(() => expect(frames.exitOf('exec-kill')).toMatchObject({ cause: 'killed', exitCode: 143 }), { timeout: 20_000 });
    });

    it('stops a command whose output passes the cap, and forwards no more than the cap', async () => {
        const frames = heard();
        new Execs(runtime, frames.push).start(specOf('exec-flood', `head -c ${MAX_OUTPUT_BYTES * 2} /dev/zero; sleep 300`), container);

        await vi.waitFor(() => expect(frames.exitOf('exec-flood')?.cause).toBe('output'), { timeout: 30_000 });
        expect(frames.sent('exec-flood')).toBe(MAX_OUTPUT_BYTES);
    });

    it('tunnels bytes to code-server inside the container', async () => {
        const frames = heard();
        const tunnels = new Tunnels(runtime, frames.push);
        tunnels.open({ workspaceId, tunnelId: 'tunnel-health' }, container.name);
        tunnels.write({ tunnelId: 'tunnel-health', bytes: new TextEncoder().encode('GET /healthz HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n') });
        tunnels.end({ tunnelId: 'tunnel-health' });

        await vi.waitFor(() => expect(frames.isClosed('tunnel-health')).toBe(true), { timeout: 40_000 });
        expect(frames.tunnelBytes('tunnel-health')).toMatch(/^HTTP\/1\.1 200 OK/);
    });
});
