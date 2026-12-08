import { Compiler } from '@/compile';
import { Archives } from '@/archives';
import { Containers } from '@/containers';
import { Execs } from '@/exec';
import { apiBase } from '@/exchange';
import { factsOf, loadOf } from '@/facts';
import { WorkspaceFiles } from '@/files';
import { Ledger } from '@/ledger';
import { Push } from '@/push';
import { removeWorkspace } from '@/removal';
import { ContainerRuntime } from '@/runtime';
import { Tunnels } from '@/tunnels';
import { usageOf } from '@/usage';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { binary } from '@pollium/readable-contracts/gateway';
import { ExecExit, RUNNER_PROTOCOL, RunnerCall, RunnerInput, RunnerMessages, RunnerOutput, TunnelData, TunnelTarget } from '@science/contracts/runner/domain';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { runnerGateway } from '@science/contracts/runner/routes';
import { fromWire, toWire } from '@science/contracts/runner/wire';
import typia from 'typia';

export interface Machine{
    root: string;
    ledger: string;
    prefix: string;
    runtime: ContainerRuntime | null;
}

export interface RunnerOptions extends Machine{
    api: string;
    credential: string;
    version: string;
}

export interface Streams{
    execs: Execs;
    tunnels: Tunnels;
}

type Handler<T extends RunnerCall> = (input: RunnerInput<T>) => Promise<RunnerOutput<T>>;

type InputGuard<T extends RunnerCall> = (value: unknown) => value is RunnerInput<T>;

export type Handlers = { [T in RunnerCall]: Handler<T> };

const INPUTS: { [T in RunnerCall]: InputGuard<T> } = {
    'workspace.start': typia.createIs<RunnerInput<'workspace.start'>>(),
    'workspace.stop': typia.createIs<RunnerInput<'workspace.stop'>>(),
    'workspace.remove': typia.createIs<RunnerInput<'workspace.remove'>>(),
    'workspace.pack': typia.createIs<RunnerInput<'workspace.pack'>>(),
    'workspace.unpack': typia.createIs<RunnerInput<'workspace.unpack'>>(),
    'archive.pull': typia.createIs<RunnerInput<'archive.pull'>>(),
    'archive.push': typia.createIs<RunnerInput<'archive.push'>>(),
    'archive.drop': typia.createIs<RunnerInput<'archive.drop'>>(),
    'files.list': typia.createIs<RunnerInput<'files.list'>>(),
    'files.dir': typia.createIs<RunnerInput<'files.dir'>>(),
    'files.read': typia.createIs<RunnerInput<'files.read'>>(),
    'files.write': typia.createIs<RunnerInput<'files.write'>>(),
    'compile': typia.createIs<RunnerInput<'compile'>>(),
    'compile.pdf': typia.createIs<RunnerInput<'compile.pdf'>>(),
    'exec.start': typia.createIs<RunnerInput<'exec.start'>>(),
    'exec.kill': typia.createIs<RunnerInput<'exec.kill'>>(),
    'tunnel.open': typia.createIs<RunnerInput<'tunnel.open'>>()
};

const isTunnelData = typia.createIs<TunnelData>();
const isTunnelTarget = typia.createIs<TunnelTarget>();
const isExecExit = typia.createIs<ExecExit>();

const HEARTBEAT_MS = 15_000;
const STUCK_MS = 60_000;

const isCall = (type: string): type is RunnerCall => type in INPUTS;

export const channelUrl = (api: string): string => `${apiBase(api).replace(/^http/, 'ws')}${runnerGateway.channel}`;

export const streamsOf = (runtime: ContainerRuntime | null, push: Push): Streams => ({ execs: new Execs(runtime, push), tunnels: new Tunnels(runtime, push) });

export const handlersOf = ({ root, ledger, prefix, runtime }: Machine, { execs, tunnels }: Streams): Handlers => {
    const files = new WorkspaceFiles(root, new Ledger(ledger));
    const compiler = new Compiler(runtime, prefix);
    const containers = new Containers(runtime, prefix);
    const archives = new Archives(root, containers);

    return {
        'workspace.start': async (spec) => containers.start(spec, await files.prepare(spec)),
        'workspace.stop': (target) => containers.stop(target),
        'workspace.remove': (removal) => removeWorkspace(removal, files, containers),
        'workspace.pack': async (job) => archives.pack(containers.packer(await files.directoryOf(job), job.image), job),
        'workspace.unpack': async (job) => {
            const folder = await files.prepare(job);
            if(await files.madeFolderOf(job) !== folder) throw RunnerErrors.ForeignFolder();
            await archives.unpack(job, folder);

            return { archive: job.archive };
        },
        'archive.pull': (range) => archives.pull(range),
        'archive.push': (part) => archives.push(part),
        'archive.drop': (target) => archives.drop(target),
        'files.list': (target) => files.list(target),
        'files.dir': (target) => files.dir(target),
        'files.read': (target) => files.read(target),
        'files.write': (target) => files.write(target),
        'compile': async (job) => compiler.compile(job, await files.directoryOf(job)),
        'compile.pdf': (target) => files.pdf(target),
        'exec.start': async (spec) => execs.start(spec, await containers.start(spec, await files.directoryOf(spec))),
        'exec.kill': (target) => execs.kill(target),
        'tunnel.open': async (spec) => tunnels.open(spec, containers.nameOf(spec.workspaceId))
    };
};

export const answerOf = <T extends RunnerCall>(type: T, handlers: Handlers) => async (data: unknown, bytes?: Uint8Array): Promise<unknown> => {
    const input = fromWire(data, bytes);
    const isInput: InputGuard<T> = INPUTS[type];
    if(!isInput(input)) throw RunnerErrors.MalformedRequest(type);
    const handle: Handler<T> = handlers[type];
    const answer = toWire(await handle(input));

    return answer.bytes === undefined ? answer.fields : binary(answer.fields, answer.bytes);
};

const exitOf = (type: keyof RunnerMessages, frame: unknown): ExecExit | null => type === 'exec.exit' && isExecExit(frame) ? frame : null;

export const pushOf = (client: GatewayClient, missed: ExecExit[]): Push => (type, frame) => {
    const { fields, bytes } = toWire(frame);
    const exit = exitOf(type, frame);
    if(!client.send(type, fields, { bytes, queue: false }) && exit !== null) missed.push(exit);
};

const listen = (client: GatewayClient, { execs, tunnels }: Streams, missed: ExecExit[]) => {
    client.on('tunnel.data', (data, bytes) => {
        const frame = fromWire(data, bytes);
        if(isTunnelData(frame)) tunnels.write(frame);
    });
    client.on('tunnel.close', (data) => {
        if(isTunnelTarget(data)) tunnels.end(data);
    });
    client.onStatus((status) => {
        if(status === 'open'){
            client.send('exec.running', { execIds: execs.runningIds(), ended: missed.splice(0) }, { queue: false });
            return;
        }
        tunnels.closeAll();
        if(status === 'closed') execs.stopAll();
    });
};

export const watchStuck = (client: GatewayClient, now = () => Date.now()) => {
    let changedAt = now();
    client.onStatus(() => {
        changedAt = now();
    });
    const check = () => {
        if(client.status === 'open' || client.status === 'closed' || now() - changedAt < STUCK_MS) return;
        changedAt = now();
        client.reconnect();
    };

    return setInterval(check, HEARTBEAT_MS).unref();
};

export const startRunner = async (options: RunnerOptions): Promise<GatewayClient> => {
    const facts = await factsOf(options.root, options.runtime);
    const client = new GatewayClient(channelUrl(options.api), { token: options.credential });
    const missed: ExecExit[] = [];
    const streams = streamsOf(options.runtime, pushOf(client, missed));
    const handlers = handlersOf(options, streams);
    client.join('runner.hello', { protocol: RUNNER_PROTOCOL, version: options.version, facts });
    for(const type of Object.keys(handlers).filter(isCall)) client.answer(type, answerOf(type, handlers));
    listen(client, streams, missed);
    let isSampling = false;
    const beat = () => {
        if(isSampling) return;
        isSampling = true;
        void usageOf(options.root, options.runtime, options.prefix)
            .catch(() => ({}))
            .then((usage) => client.send('runner.heartbeat', { load: loadOf(), ...usage }, { queue: false }))
            .finally(() => {
                isSampling = false;
            });
    };
    setInterval(beat, HEARTBEAT_MS).unref();
    watchStuck(client);
    client.onStatus((status) => {
        if(status === 'open') beat();
    });

    return client;
};
