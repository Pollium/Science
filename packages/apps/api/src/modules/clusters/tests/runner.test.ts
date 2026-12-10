import Cluster from '@/modules/clusters/models/Cluster';
import { runnerHub } from '@/modules/clusters/services/runner-hub';
import { FACTS, clusterOf, fakeRunner, runnerUrl, signIn } from '@/modules/clusters/tests/support';
import Workspace from '@/modules/workspaces/models/Workspace';
import { useApp } from '@tests/app';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { request } from '@pollium/readable/testing/request';
import { RuntimeError } from '@pollium/readable-contracts/errors';
import { binary } from '@pollium/readable-contracts/gateway';
import { clusterRoutes } from '@science/contracts/clusters/routes';
import { RUNNER_PROTOCOL } from '@science/contracts/runner/domain';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

const CREDENTIAL = 'scr_test-credential';
const TARGET = { workspaceId: 'workspace', directory: '/srv/science/a' };

describe('the runner channel', () => {
    const ctx = useApp();
    const runners: GatewayClient[] = [];
    let url = '';

    beforeAll(async () => {
        url = await runnerUrl(ctx.app);
    });

    afterEach(() => {
        for(const runner of runners.splice(0)) runner.close();
    });

    const connect = async (answers: Record<string, (data: unknown, bytes?: Uint8Array) => unknown> = {}): Promise<GatewayClient> => {
        const runner = await fakeRunner(url, CREDENTIAL, answers);
        runners.push(runner);

        return runner;
    };

    const statusOf = async (headers: Record<string, string>, id: string) => (await request(ctx.app, clusterRoutes.read, { headers, params: { id } })).data();

    it('shows a cluster online while its runner is connected, and offline once it leaves', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const cluster = await clusterOf(ada.labId, CREDENTIAL);
        const runner = await connect();

        expect((await statusOf(ada.headers, cluster.id)).status).toBe('online');
        runner.close();
        await vi.waitFor(async () => expect((await statusOf(ada.headers, cluster.id)).status).toBe('offline'));
    });

    it('takes the facts from hello and the load from the heartbeat', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const cluster = await clusterOf(ada.labId, CREDENTIAL);
        const runner = await connect();
        await runner.request('runner.hello', { protocol: RUNNER_PROTOCOL, version: '0.0.0', facts: { ...FACTS, host: 'ws-office', cores: 24, gpus: [{ model: 'NVIDIA RTX 4090', memoryGb: 24, count: 1 }] } });
        await runner.request('runner.heartbeat', { load: 0.91 });
        const read = await statusOf(ada.headers, cluster.id);

        expect(read.host).toBe('ws-office');
        expect(read.cores).toBe(24);
        expect(read.gpus).toEqual([{ model: 'NVIDIA RTX 4090', memoryGb: 24, count: 1 }]);
        expect(read.load).toBeCloseTo(0.91);
        expect(read.status).toBe('busy');
    });

    it('keeps the memory, swap and disk in use and what each of its workspaces takes', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const cluster = await clusterOf(ada.labId, CREDENTIAL);
        const other = await clusterOf(ada.labId, null);
        const mine = await Workspace.create({ labId: ada.labId, pipelineId: cluster.id, clusterId: cluster.id, image: 'i', path: '/a', editorUrl: 'e', cpuLimit: 4, memoryGb: 8, tools: [] }).save();
        const theirs = await Workspace.create({ labId: ada.labId, pipelineId: other.id, clusterId: other.id, image: 'i', path: '/b', editorUrl: 'e', cpuLimit: 4, memoryGb: 8, tools: [] }).save();
        const runner = await connect();
        await runner.request('runner.heartbeat', { load: 0.4, memoryUsedGb: 41.5, swapGb: 8, swapUsedGb: 2.5, diskUsedGb: 620, workspaces: [{ workspaceId: mine.id, memoryGb: 6.2 }, { workspaceId: theirs.id, memoryGb: 7 }] });
        const read = await statusOf(ada.headers, cluster.id);

        expect(read.memoryUsedGb).toBeCloseTo(41.5);
        expect(read.swapGb).toBe(8);
        expect(read.swapUsedGb).toBeCloseTo(2.5);
        expect(read.diskUsedGb).toBe(620);
        expect((await Workspace.findOneByOrFail({ id: mine.id })).memoryUsedGb).toBeCloseTo(6.2);
        expect((await Workspace.findOneByOrFail({ id: theirs.id })).memoryUsedGb).toBeNull();
    });

    it('refuses a hello from another protocol', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        await clusterOf(ada.labId, CREDENTIAL);
        const runner = await connect();

        await expect(runner.request('runner.hello', { protocol: RUNNER_PROTOCOL + 1, version: '9.0.0', facts: FACTS })).rejects.toThrow('Runner::UnsupportedProtocol');
    });

    it('refuses a machine whose credential no cluster holds', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        await clusterOf(ada.labId, CREDENTIAL);

        await expect(fakeRunner(url, 'scr_somebody-else', {})).rejects.toThrow('Cluster::InvalidCredential');
    });

    it('hands a typed answer back from the runner, bytes included', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const cluster = await clusterOf(ada.labId, CREDENTIAL);
        await connect({
            'files.list': () => [{ path: 'paper/main.tex', size: 12, isText: true }],
            'files.read': (data: unknown) => binary({ mediaType: 'application/pdf' }, new TextEncoder().encode(JSON.stringify(data)))
        });
        const files = await runnerHub.call(cluster.id, { type: 'files.list', ...TARGET });
        const read = await runnerHub.call(cluster.id, { type: 'files.read', ...TARGET, path: 'paper/main.tex' });

        expect(files).toEqual([{ path: 'paper/main.tex', size: 12, isText: true }]);
        expect(read.mediaType).toBe('application/pdf');
        expect(JSON.parse(new TextDecoder().decode(read.bytes))).toEqual({ ...TARGET, path: 'paper/main.tex' });
    });

    it('sends the bytes of a write as a binary frame', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const cluster = await clusterOf(ada.labId, CREDENTIAL);
        const written: string[] = [];
        await connect({
            'files.write': (data: unknown, bytes?: Uint8Array) => {
                written.push(new TextDecoder().decode(bytes));

                return { path: 'paper/main.tex', size: bytes?.length ?? 0, isText: true };
            }
        });
        const answer = await runnerHub.call(cluster.id, { type: 'files.write', ...TARGET, path: 'paper/main.tex', bytes: new TextEncoder().encode('\\section{A}') });

        expect(written).toEqual(['\\section{A}']);
        expect(answer.size).toBe(11);
    });

    it('answers a runner refusal with its own status', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const cluster = await clusterOf(ada.labId, CREDENTIAL);
        await connect({
            'files.read': () => {
                throw RunnerErrors.OutsideWorkspace();
            }
        });
        const refused = await runnerHub.call(cluster.id, { type: 'files.read', ...TARGET, path: '../etc/passwd' }).catch((error: unknown) => error);

        expect(refused).toBeInstanceOf(RuntimeError);
        expect(refused).toMatchObject({ message: 'Runner::OutsideWorkspace', statusCode: 403 });
    });

    it('refuses an answer that does not fit the protocol', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const cluster = await clusterOf(ada.labId, CREDENTIAL);
        await connect({ 'files.list': () => ({ files: 'none' }) });

        await expect(runnerHub.call(cluster.id, { type: 'files.list', ...TARGET })).rejects.toThrow('Runner::MalformedAnswer:files.list');
    });

    it('refuses a call to a cluster with no runner', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const cluster = await clusterOf(ada.labId, CREDENTIAL);

        await expect(runnerHub.call(cluster.id, { type: 'files.list', ...TARGET })).rejects.toMatchObject({ message: 'Runner::Offline', statusCode: 503 });
    });

    it('cuts the runner off when its cluster is removed', async () => {
        const ada = await signIn(ctx.app, 'ada@lab.test');
        const cluster = await clusterOf(ada.labId, CREDENTIAL);
        const runner = await connect();
        const refusals: string[] = [];
        runner.onError((code) => refusals.push(code));
        await request(ctx.app, clusterRoutes.remove, { headers: ada.headers, params: { id: cluster.id } });

        await vi.waitFor(() => expect(refusals).toEqual(['Cluster::InvalidCredential']));
        expect(runnerHub.isConnected(cluster.id)).toBe(false);
        expect(await Cluster.findOneBy({ id: cluster.id })).toBeNull();
    });
});
