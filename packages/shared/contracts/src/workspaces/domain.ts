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

export interface WorkspaceFile{
    path: string;
    size: number;
    isText: boolean;
}

export interface CompileError{
    file: string;
    line: number;
    message: string;
}

export interface CompileResult{
    isOk: boolean;
    seconds: number;
    errors: CompileError[];
}
