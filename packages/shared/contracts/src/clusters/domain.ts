export type ClusterOs = 'linux' | 'macos' | 'windows';

export type ClusterStatus = 'online' | 'busy' | 'offline';

export interface Gpu{
    model: string;
    memoryGb: number;
    count: number;
}

export interface Cluster{
    id: string;
    name: string;
    host: string;
    os: ClusterOs;
    osVersion: string;
    status: ClusterStatus;
    cores: number;
    memoryGb: number;
    diskGb: number;
    gpus: Gpu[];
    runtime: string;
    load: number;
    workspaceIds: string[];
    connectedAt: string;
    lastSeenAt: string;
}
