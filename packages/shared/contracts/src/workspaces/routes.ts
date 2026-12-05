import { get, post, put } from '@pollium/readable-contracts/routing';
import { CompileResult, EditorSession, FileQuery, FileText, RewriteRequest, Workspace, WorkspaceFile } from './domain';

export const workspaceRoutes = {
    read: get<Workspace>('/workspaces/:id'),
    files: get<WorkspaceFile[]>('/workspaces/:id/files'),
    file: get<Blob, FileQuery>('/workspaces/:id/file'),
    writeFile: put<FileText, void, FileQuery>('/workspaces/:id/file'),
    compile: post<never, CompileResult>('/workspaces/:id/compile'),
    pdf: get<Blob>('/workspaces/:id/pdf'),
    rewrite: post<RewriteRequest, string>('/workspaces/:id/rewrite'),
    openEditor: post<never, EditorSession>('/workspaces/:id/editor-session')
};
