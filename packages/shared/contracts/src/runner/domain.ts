import { MachineFacts } from '../clusters/domain';
import { CompileResult, WorkspaceEntry, WorkspaceFile } from '../workspaces/domain';

export const RUNNER_PROTOCOL = 1;

export const ARCHIVE_CHUNK_BYTES = 524_288;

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

export interface WorkspaceUsage{
    workspaceId: string;
    memoryGb: number;
}

export interface RunningExecs{
    execIds: string[];
    ended: ExecExit[];
}

export interface RunnerHeartbeat{
    load: number;
    memoryUsedGb?: number;
    swapGb?: number;
    swapUsedGb?: number;
    diskUsedGb?: number;
    workspaces?: WorkspaceUsage[];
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

export interface WorkspaceRemoval extends WorkspaceTarget{
    image: string;
}

export interface RemovedWorkspace{
    name: string;
    directory: string | null;
}

export interface ArchiveTarget{
    archive: string;
}

export interface PackJob extends WorkspaceTarget, ArchiveTarget{
    image: string;
}

export interface PackedArchive{
    size: number;
    sha256: string;
}

export interface ArchiveRange extends ArchiveTarget{
    offset: number;
}

export interface ArchiveChunk{
    bytes: Uint8Array;
}

export interface ArchivePart extends ArchiveRange{
    bytes: Uint8Array;
}

export interface ArchiveReceived{
    size: number;
}

export interface UnpackJob extends WorkspaceTarget, ArchiveTarget, PackedArchive{
    image: string;
}

export interface FileTarget extends WorkspaceTarget{
    path: string;
}

export interface FolderTarget extends WorkspaceTarget{
    folder: string;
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

export type ExecStream = 'stdout' | 'stderr';

export type ExitCause = 'exit' | 'timeout' | 'output' | 'killed';

export interface ExecTarget{
    execId: string;
}

export interface ExecSpec extends WorkspaceSpec, ExecTarget{
    command: string;
    cwd: string;
    env: Record<string, string>;
    timeoutMs: number;
}

export interface ExecStarted extends ExecTarget{
    container: string;
}

export interface ExecOutput extends ExecTarget{
    stream: ExecStream;
    bytes: Uint8Array;
}

export interface ExecExit extends ExecTarget{
    exitCode: number | null;
    cause: ExitCause;
}

export interface TunnelTarget{
    tunnelId: string;
}

export interface TunnelSpec extends TunnelTarget{
    workspaceId: string;
}

export interface TunnelData extends TunnelTarget{
    bytes: Uint8Array;
}

export interface RunnerMessages{
    'runner.hello': RunnerHello;
    'runner.heartbeat': RunnerHeartbeat;
    'exec.output': ExecOutput;
    'exec.exit': ExecExit;
    'exec.running': RunningExecs;
    'tunnel.data': TunnelData;
    'tunnel.close': TunnelTarget;
}

export interface RunnerFrames{
    'tunnel.data': TunnelData;
    'tunnel.close': TunnelTarget;
}

interface Exchange<Input, Output>{
    input: Input;
    output: Output;
}

export interface RunnerCalls{
    'workspace.start': Exchange<WorkspaceSpec, WorkspaceContainer>;
    'workspace.stop': Exchange<WorkspaceTarget, WorkspaceContainer>;
    'workspace.remove': Exchange<WorkspaceRemoval, RemovedWorkspace>;
    'workspace.pack': Exchange<PackJob, PackedArchive>;
    'workspace.unpack': Exchange<UnpackJob, ArchiveTarget>;
    'archive.pull': Exchange<ArchiveRange, ArchiveChunk>;
    'archive.push': Exchange<ArchivePart, ArchiveReceived>;
    'archive.drop': Exchange<ArchiveTarget, ArchiveTarget>;
    'files.list': Exchange<WorkspaceTarget, WorkspaceFile[]>;
    'files.dir': Exchange<FolderTarget, WorkspaceEntry[]>;
    'files.read': Exchange<FileTarget, FileContent>;
    'files.write': Exchange<FileWrite, WorkspaceFile>;
    'compile': Exchange<CompileJob, CompileResult>;
    'compile.pdf': Exchange<WorkspaceTarget, FileContent>;
    'exec.start': Exchange<ExecSpec, ExecStarted>;
    'exec.kill': Exchange<ExecTarget, ExecTarget>;
    'tunnel.open': Exchange<TunnelSpec, TunnelTarget>;
}

export type RunnerCall = keyof RunnerCalls;

export type RunnerInput<T extends RunnerCall> = RunnerCalls[T]['input'];

export type RunnerOutput<T extends RunnerCall> = RunnerCalls[T]['output'];

export type RunnerRequest<T extends RunnerCall> = { type: T } & RunnerInput<T>;
