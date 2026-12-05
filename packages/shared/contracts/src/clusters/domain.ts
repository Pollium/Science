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

export interface Cluster extends MachineFacts{
    id: string;
    name: string;
    status: ClusterStatus;
    load: number;
    workspaceIds: string[];
    connectedAt: string;
    lastSeenAt: string;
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
