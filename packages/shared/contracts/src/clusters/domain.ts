import { PipelineKind, PipelineStatus, StageId } from '../pipelines/domain';

export type ClusterOs = 'linux' | 'macos' | 'windows';

export type ClusterStatus = 'online' | 'busy' | 'offline';

export interface Gpu{
    model: string;
    memoryGb: number;
    count: number;
}

export interface MachineFacts{
    host: string;
    os: ClusterOs;
    osVersion: string;
    cores: number;
    memoryGb: number;
    diskGb: number;
    gpus: Gpu[];
    runtime: string;
}

export interface Activity{
    agent: string;
    task: string;
}

export interface Workload{
    workspaceId: string;
    pipelineId: string;
    title: string;
    kind: PipelineKind;
    stage: StageId | null;
    status: PipelineStatus;
    cpuLimit: number;
    memoryGb: number;
    memoryUsedGb: number | null;
    activity: Activity | null;
    startedAt: string;
}

export interface Cluster extends MachineFacts{
    id: string;
    name: string;
    status: ClusterStatus;
    load: number;
    memoryUsedGb: number | null;
    swapGb: number | null;
    swapUsedGb: number | null;
    diskUsedGb: number | null;
    workloads: Workload[];
    connectedAt: string;
    lastSeenAt: string;
}

export interface RenameClusterInput{
    name: string;
}

export type ConnectMethod = ClusterOs | 'docker';

export interface ConnectGrant{
    id: string;
    token: string;
    expiresAt: string;
    commands: Record<ConnectMethod, string>;
}

export interface ConnectState{
    id: string;
    expiresAt: string;
    cluster: Cluster | null;
}
