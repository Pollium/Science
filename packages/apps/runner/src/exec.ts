import { ran } from '@/process';
import { Push } from '@/push';
import { ContainerRuntime } from '@/runtime';
import { ExecSpec, ExecStarted, ExecStream, ExecTarget, ExitCause, WorkspaceContainer } from '@science/contracts/runner/domain';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { ChildProcessByStdio, spawn } from 'node:child_process';
import { Readable } from 'node:stream';

interface Running{
    child: ChildProcessByStdio<null, Readable, Readable>;
    container: string;
    cause: ExitCause;
    sent: number;
    timer: NodeJS.Timeout;
}

export const MAX_OUTPUT_BYTES = 64 * 1024 * 1024;
const MAX_TIMEOUT_MS = 2 ** 31 - 1;
const KILL_GRACE_MS = 5_000;
const LAUNCH = 'echo $$ > "$2" && exec bash -lc "$1"';

const groupFileOf = (execId: string): string => `/tmp/.science-exec-${execId}`;

const envArgsOf = (env: Record<string, string>): string[] => Object.entries(env).flatMap(([name, value]) => ['-e', `${name}=${value}`]);

export class Execs{
    #runtime: ContainerRuntime | null;
    #push: Push;
    #running = new Map<string, Running>();

    constructor(runtime: ContainerRuntime | null, push: Push){
        this.#runtime = runtime;
        this.#push = push;
    }

    start(spec: ExecSpec, container: WorkspaceContainer): ExecStarted{
        const { execId } = spec;
        if(this.#runtime === null) throw RunnerErrors.NoRuntime();
        if(this.#running.has(execId) || spec.timeoutMs < 1 || spec.timeoutMs > MAX_TIMEOUT_MS) throw RunnerErrors.MalformedRequest('exec.start');
        const args = ['exec', '-w', spec.cwd, ...envArgsOf(spec.env), container.name, 'bash', '-c', LAUNCH, 'science-exec', spec.command, groupFileOf(execId)];
        const child = spawn(this.#runtime.command, args, { stdio: ['ignore', 'pipe', 'pipe'] });
        const timer = setTimeout(() => void this.#stop(execId, 'timeout'), spec.timeoutMs);
        this.#running.set(execId, { child, container: container.name, cause: 'exit', sent: 0, timer });
        child.stdout.on('data', (chunk: Buffer) => this.#forward(execId, 'stdout', chunk));
        child.stderr.on('data', (chunk: Buffer) => this.#forward(execId, 'stderr', chunk));
        child.once('error', () => this.#exited(execId, null));
        child.once('close', (code) => this.#exited(execId, code));

        return { execId, container: container.name };
    }

    async kill({ execId }: ExecTarget): Promise<ExecTarget>{
        if(!this.#running.has(execId)) throw RunnerErrors.ExecMissing();
        await this.#stop(execId, 'killed');

        return { execId };
    }

    runningIds(): string[]{
        return [...this.#running.keys()];
    }

    stopAll(){
        for(const execId of this.#running.keys()) void this.#stop(execId, 'killed');
    }

    #forward(execId: string, stream: ExecStream, chunk: Buffer){
        const running = this.#running.get(execId);
        if(running === undefined || running.cause === 'output') return;
        const room = MAX_OUTPUT_BYTES - running.sent;
        const bytes = chunk.length > room ? chunk.subarray(0, room) : chunk;
        running.sent += bytes.length;
        if(bytes.length > 0) this.#push('exec.output', { execId, stream, bytes });
        if(chunk.length > room) void this.#stop(execId, 'output');
    }

    async #stop(execId: string, cause: ExitCause){
        const running = this.#running.get(execId);
        if(running === undefined || running.cause !== 'exit') return;
        running.cause = cause;
        clearTimeout(running.timer);
        running.timer = setTimeout(() => void this.#forceStop(execId, running), KILL_GRACE_MS);
        await this.#signal(execId, running, 'TERM');
    }

    async #forceStop(execId: string, running: Running){
        await this.#signal(execId, running, 'KILL');
        running.child.kill('SIGKILL');
    }

    async #signal(execId: string, running: Running, signal: 'TERM' | 'KILL'){
        if(this.#runtime === null) return;
        await ran(this.#runtime.command, ['exec', running.container, 'sh', '-c', `kill -${signal} -"$(cat ${groupFileOf(execId)})"`]);
    }

    #exited(execId: string, exitCode: number | null){
        const running = this.#running.get(execId);
        if(running === undefined) return;
        this.#running.delete(execId);
        clearTimeout(running.timer);
        this.#push('exec.exit', { execId, exitCode, cause: running.cause });
    }
}
