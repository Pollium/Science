import { lastLineOf, ran } from '@/process';
import { ChildProcessWithoutNullStreams, spawn } from 'node:child_process';
import { ContainerRuntime } from '@/runtime';
import { ContainerState, WorkspaceContainer, WorkspaceSpec, WorkspaceTarget } from '@science/contracts/runner/domain';
import { RunnerErrors } from '@science/contracts/runner/errors';

type Presence = ContainerState | 'absent';

const RUNNING = 'true';
const LABEL = 'science.workspace';
const TRANSFER_CPU_SHARES = 4096;

export class Containers{
    #runtime: ContainerRuntime | null;
    #prefix: string;

    constructor(runtime: ContainerRuntime | null, prefix: string){
        this.#runtime = runtime;
        this.#prefix = prefix;
    }

    async start(spec: WorkspaceSpec, directory: string): Promise<WorkspaceContainer>{
        const name = this.nameOf(spec.workspaceId);
        const presence = await this.#presenceOf(name);
        if(presence === 'running') return { name, state: 'running' };
        if(presence === 'stopped') await this.#run(['start', name]);
        else await this.#run(['run', '-d', '--init', '--name', name, '--label', `${LABEL}=${spec.workspaceId}`, '--cpus', String(spec.cpuLimit), '--memory', `${spec.memoryGb}g`, '-v', `${directory}:/workspace`, spec.image]);

        return { name, state: 'running' };
    }

    async stop(target: WorkspaceTarget): Promise<WorkspaceContainer>{
        const name = this.nameOf(target.workspaceId);
        if(await this.#presenceOf(name) === 'running') await this.#run(['stop', name]);

        return { name, state: 'stopped' };
    }

    async remove(target: WorkspaceTarget): Promise<string>{
        const name = this.nameOf(target.workspaceId);
        if(this.#runtime === null) return name;
        if(await this.#presenceOf(name) !== 'absent') await this.#run(['rm', '--force', '--volumes', name]);

        return name;
    }

    async empty(directory: string, image: string){
        await this.#run(['run', '--rm', '--network', 'none', '--user', 'root', '--entrypoint', 'find', '-v', `${directory}:/workspace`, image, '/workspace', '-mindepth', '1', '-delete']);
    }

    packer(directory: string, image: string): ChildProcessWithoutNullStreams{
        return spawn(this.#command(), ['run', '--rm', '-i', '--network', 'none', '--cpu-shares', String(TRANSFER_CPU_SHARES), '--user', 'root', '--entrypoint', 'tar', '-v', `${directory}:/workspace:ro`, image, '-c', '-I', 'gzip -1', '-f', '-', '-C', '/workspace', '.']);
    }

    unpacker(directory: string, image: string): ChildProcessWithoutNullStreams{
        return spawn(this.#command(), ['run', '--rm', '-i', '--network', 'none', '--cpu-shares', String(TRANSFER_CPU_SHARES), '--user', 'root', '--entrypoint', 'tar', '-v', `${directory}:/workspace`, image, '-xzf', '-', '-C', '/workspace']);
    }

    nameOf(workspaceId: string): string{
        return `${this.#prefix}${workspaceId}`;
    }

    async #presenceOf(name: string): Promise<Presence>{
        const inspected = await ran(this.#command(), ['inspect', '--format', '{{.State.Running}}', name]);
        if(!inspected.isOk) return 'absent';

        return inspected.stdout.trim() === RUNNING ? 'running' : 'stopped';
    }

    async #run(args: string[]){
        const outcome = await ran(this.#command(), args);
        if(!outcome.isOk) throw RunnerErrors.ContainerFailed(lastLineOf(outcome.stderr, args[0]));
    }

    #command(): string{
        if(this.#runtime === null) throw RunnerErrors.NoRuntime();

        return this.#runtime.command;
    }
}
