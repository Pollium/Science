import { Connection } from '@pollium/readable/gateway/Connection';
import { RuntimeError, baseCodeOf } from '@pollium/readable-contracts/errors';
import { Binary, SocketClose } from '@pollium/readable-contracts/gateway';
import { ClusterErrors } from '@science/contracts/clusters/errors';
import { RunnerCall, RunnerOutput, RunnerRequest } from '@science/contracts/runner/domain';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { fromWire, toWire } from '@science/contracts/runner/wire';
import typia from 'typia';

type AnswerGuard<T extends RunnerCall> = (value: unknown) => value is RunnerOutput<T>;

const ANSWERS: { [T in RunnerCall]: AnswerGuard<T> } = {
    'workspace.start': typia.createIs<RunnerOutput<'workspace.start'>>(),
    'workspace.stop': typia.createIs<RunnerOutput<'workspace.stop'>>(),
    'workspace.remove': typia.createIs<RunnerOutput<'workspace.remove'>>(),
    'workspace.pack': typia.createIs<RunnerOutput<'workspace.pack'>>(),
    'workspace.unpack': typia.createIs<RunnerOutput<'workspace.unpack'>>(),
    'archive.pull': typia.createIs<RunnerOutput<'archive.pull'>>(),
    'archive.push': typia.createIs<RunnerOutput<'archive.push'>>(),
    'archive.drop': typia.createIs<RunnerOutput<'archive.drop'>>(),
    'files.list': typia.createIs<RunnerOutput<'files.list'>>(),
    'files.dir': typia.createIs<RunnerOutput<'files.dir'>>(),
    'files.read': typia.createIs<RunnerOutput<'files.read'>>(),
    'files.write': typia.createIs<RunnerOutput<'files.write'>>(),
    'compile': typia.createIs<RunnerOutput<'compile'>>(),
    'compile.pdf': typia.createIs<RunnerOutput<'compile.pdf'>>(),
    'exec.start': typia.createIs<RunnerOutput<'exec.start'>>(),
    'exec.kill': typia.createIs<RunnerOutput<'exec.kill'>>(),
    'tunnel.open': typia.createIs<RunnerOutput<'tunnel.open'>>()
};

const SECOND_MS = 1_000;
const HOUR_MS = 3_600_000;

const TIMEOUT_MS: Record<RunnerCall, number> = {
    'workspace.start': 600 * SECOND_MS,
    'workspace.stop': 60 * SECOND_MS,
    'workspace.remove': 300 * SECOND_MS,
    'workspace.pack': HOUR_MS,
    'workspace.unpack': HOUR_MS,
    'archive.pull': 60 * SECOND_MS,
    'archive.push': 60 * SECOND_MS,
    'archive.drop': 30 * SECOND_MS,
    'files.list': 30 * SECOND_MS,
    'files.dir': 30 * SECOND_MS,
    'files.read': 30 * SECOND_MS,
    'files.write': 30 * SECOND_MS,
    'compile': 300 * SECOND_MS,
    'compile.pdf': 30 * SECOND_MS,
    'exec.start': 600 * SECOND_MS,
    'exec.kill': 30 * SECOND_MS,
    'tunnel.open': 30 * SECOND_MS
};

const RUNNER_STATUSES = new Map<string, number>(Object.entries(RunnerErrors.causes));
const RUNNER_PREFIX = `${RunnerErrors.domain}::`;

const refusalOf = (error: unknown): unknown => {
    if(!(error instanceof RuntimeError)) return error;
    const code = baseCodeOf(error.message);
    const status = code.startsWith(RUNNER_PREFIX) ? RUNNER_STATUSES.get(code.slice(RUNNER_PREFIX.length)) : undefined;

    return status === undefined ? error : new RuntimeError(error.message, status);
};

export class RunnerHub{
    #links = new Map<string, Connection>();

    attach(clusterIds: string[], connection: Connection){
        for(const clusterId of clusterIds) this.#links.set(clusterId, connection);
    }

    detach(connection: Connection): string[]{
        const released = this.clustersOf(connection);
        for(const clusterId of released) this.#links.delete(clusterId);

        return released;
    }

    release(clusterId: string){
        const connection = this.#links.get(clusterId);
        this.#links.delete(clusterId);
        if(connection === undefined || [...this.#links.values()].includes(connection)) return;
        connection.close(SocketClose.AccessRevoked, ClusterErrors.InvalidCredential().message);
    }

    clustersOf(connection: Connection): string[]{
        return [...this.#links].filter(([, held]) => held === connection).map(([clusterId]) => clusterId);
    }

    isConnected(clusterId: string): boolean{
        return this.#links.has(clusterId);
    }

    linkOf(clusterId: string): Connection{
        const connection = this.#links.get(clusterId);
        if(connection === undefined) throw RunnerErrors.Offline();

        return connection;
    }

    async call<T extends RunnerCall>(clusterId: string, request: RunnerRequest<T>): Promise<RunnerOutput<T>>{
        const connection = this.linkOf(clusterId);
        const { type, ...input } = request;
        const value = await this.#ask(connection, type, input);
        const isAnswer: AnswerGuard<T> = ANSWERS[type];
        if(!isAnswer(value)) throw RunnerErrors.MalformedAnswer(type);

        return value;
    }

    async #ask(connection: Connection, type: RunnerCall, input: object): Promise<unknown>{
        const { fields, bytes } = toWire(input);
        try{
            const answer = await connection.request<unknown>(type, fields, { bytes, timeoutMs: TIMEOUT_MS[type] });

            return answer instanceof Binary ? fromWire(answer.data, answer.bytes) : answer;
        }catch(error: unknown){
            throw refusalOf(error);
        }
    }
}

export const runnerHub = new RunnerHub();
