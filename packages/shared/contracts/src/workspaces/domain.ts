export interface InstalledTool{
    name: string;
    version: string;
    reason: string;
}

export interface Workspace{
    id: string;
    pipelineId: string;
    clusterId: string;
    image: string;
    path: string;
    editorUrl: string;
    cpuLimit: number;
    memoryGb: number;
    tools: InstalledTool[];
}
