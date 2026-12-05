import { Compiler } from '@/compile';
import { Containers } from '@/containers';
import { apiBase } from '@/exchange';
import { factsOf, loadOf } from '@/facts';
import { WorkspaceFiles } from '@/files';
import { ContainerRuntime } from '@/runtime';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { binary } from '@pollium/readable-contracts/gateway';
import { RUNNER_PROTOCOL, RunnerCall, RunnerInput, RunnerOutput } from '@science/contracts/runner/domain';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { runnerGateway } from '@science/contracts/runner/routes';
import { fromWire, toWire } from '@science/contracts/runner/wire';
import typia from 'typia';

export interface Machine{
    root: string;
    prefix: string;
    runtime: ContainerRuntime | null;
}

export interface RunnerOptions extends Machine{
    api: string;
    credential: string;
    version: string;
}

type Handler<T extends RunnerCall> = (input: RunnerInput<T>) => Promise<RunnerOutput<T>>;

type InputGuard<T extends RunnerCall> = (value: unknown) => value is RunnerInput<T>;

export type Handlers = { [T in RunnerCall]: Handler<T> };

const INPUTS: { [T in RunnerCall]: InputGuard<T> } = {
    'workspace.start': typia.createIs<RunnerInput<'workspace.start'>>(),
    'workspace.stop': typia.createIs<RunnerInput<'workspace.stop'>>(),
    'files.list': typia.createIs<RunnerInput<'files.list'>>(),
    'files.read': typia.createIs<RunnerInput<'files.read'>>(),
    'files.write': typia.createIs<RunnerInput<'files.write'>>(),
    'compile': typia.createIs<RunnerInput<'compile'>>(),
    'compile.pdf': typia.createIs<RunnerInput<'compile.pdf'>>()
};

const HEARTBEAT_MS = 15_000;

const isCall = (type: string): type is RunnerCall => type in INPUTS;

export const channelUrl = (api: string): string => `${apiBase(api).replace(/^http/, 'ws')}${runnerGateway.channel}`;

export const handlersOf = ({ root, prefix, runtime }: Machine): Handlers => {
    const files = new WorkspaceFiles(root);
    const compiler = new Compiler(runtime, prefix);
    const containers = new Containers(runtime, prefix);

    return {
        'workspace.start': async (spec) => containers.start(spec, await files.prepare(spec)),
        'workspace.stop': (target) => containers.stop(target),
        'files.list': (target) => files.list(target),
        'files.read': (target) => files.read(target),
        'files.write': (target) => files.write(target),
        'compile': async (job) => compiler.compile(job, await files.directoryOf(job)),
        'compile.pdf': (target) => files.pdf(target)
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

export const startRunner = async (options: RunnerOptions): Promise<GatewayClient> => {
    const facts = await factsOf(options.root, options.runtime);
    const handlers = handlersOf(options);
    const client = new GatewayClient(channelUrl(options.api), { token: options.credential });
    client.join('runner.hello', { protocol: RUNNER_PROTOCOL, version: options.version, facts });
    for(const type of Object.keys(handlers).filter(isCall)) client.answer(type, answerOf(type, handlers));
    const beat = () => client.send('runner.heartbeat', { load: loadOf() }, { queue: false });
    const timer = setInterval(beat, HEARTBEAT_MS);
    client.onStatus((status) => {
        if(status === 'open') beat();
        if(status === 'closed') clearInterval(timer);
    });

    return client;
};
