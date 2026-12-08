import { ChatFile } from '../chats/domain';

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

export interface EditorSession{
    expiresAt: string;
}

export interface WorkspaceFile{
    path: string;
    size: number;
    isText: boolean;
}

export interface WorkspaceEntry{
    path: string;
    size: number;
    isText: boolean;
    isFolder: boolean;
}

export interface FolderQuery{
    folder: string;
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

export interface FileQuery{
    path: string;
}

export interface FileText{
    text: string;
}

export interface RewriteRequest{
    model: string;
    path: string;
    file: string;
    passage: string;
    fromLine: number;
    toLine: number;
    request: string;
    attached: ChatFile[];
}
