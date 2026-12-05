import { MachineFacts } from '../clusters/domain';
import { CompileResult, WorkspaceFile } from '../workspaces/domain';

export const RUNNER_PROTOCOL = 1;

export interface ConnectExchange{
    token: string;
    facts: MachineFacts;
}

export interface RunnerCredential{
    clusterId: string;
    credential: string;
}

export interface RunnerHello{
    protocol: number;
    version: string;
    facts: MachineFacts;
}

export interface RunnerHeartbeat{
    load: number;
}

export interface RunnerMessages{
    'runner.hello': RunnerHello;
    'runner.heartbeat': RunnerHeartbeat;
}

export interface WorkspaceTarget{
    workspaceId: string;
    directory: string;
}

export interface WorkspaceSpec extends WorkspaceTarget{
    image: string;
    cpuLimit: number;
    memoryGb: number;
}

export interface CompileJob extends WorkspaceTarget{
    image: string;
}

export interface FileTarget extends WorkspaceTarget{
    path: string;
}

export interface FileWrite extends FileTarget{
    bytes: Uint8Array;
}

export interface FileContent{
    mediaType: string;
    bytes: Uint8Array;
}

export type ContainerState = 'running' | 'stopped';

export interface WorkspaceContainer{
    name: string;
    state: ContainerState;
}

interface Exchange<Input, Output>{
    input: Input;
    output: Output;
}

export interface RunnerCalls{
    'workspace.start': Exchange<WorkspaceSpec, WorkspaceContainer>;
    'workspace.stop': Exchange<WorkspaceTarget, WorkspaceContainer>;
    'files.list': Exchange<WorkspaceTarget, WorkspaceFile[]>;
    'files.read': Exchange<FileTarget, FileContent>;
    'files.write': Exchange<FileWrite, WorkspaceFile>;
    'compile': Exchange<CompileJob, CompileResult>;
    'compile.pdf': Exchange<WorkspaceTarget, FileContent>;
}

export type RunnerCall = keyof RunnerCalls;

export type RunnerInput<T extends RunnerCall> = RunnerCalls[T]['input'];

export type RunnerOutput<T extends RunnerCall> = RunnerCalls[T]['output'];

export type RunnerRequest<T extends RunnerCall> = { type: T } & RunnerInput<T>;
