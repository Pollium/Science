import { call } from '@pollium/readable-react/http/call';
import { CompileResult, WorkspaceEntry } from '@science/contracts/workspaces/domain';
import { workspaceRoutes } from '@science/contracts/workspaces/routes';

const UNREACHABLE: CompileResult = { isOk: false, seconds: 0, errors: [{ file: '', line: 0, message: 'The workspace did not answer.' }] };

export const entriesOf = async (workspaceId: string, folder: string): Promise<WorkspaceEntry[] | null> => {
    try{
        return await call(workspaceRoutes.entries, { path: { id: workspaceId }, query: { folder } });
    }catch{
        return null;
    }
};

export const readText = async (workspaceId: string, path: string): Promise<string | null> => {
    try{
        return await call(workspaceRoutes.file, { path: { id: workspaceId }, query: { path }, as: 'text' });
    }catch{
        return null;
    }
};

export const fileOf = async (workspaceId: string, path: string): Promise<Blob | null> => {
    try{
        return await call(workspaceRoutes.file, { path: { id: workspaceId }, query: { path }, as: 'blob' });
    }catch{
        return null;
    }
};

export const pdfOf = async (workspaceId: string): Promise<Blob | null> => {
    try{
        return await call(workspaceRoutes.pdf, { path: { id: workspaceId }, as: 'blob' });
    }catch{
        return null;
    }
};

export const writeText = async (workspaceId: string, path: string, text: string): Promise<boolean> => {
    try{
        await call(workspaceRoutes.writeFile, { path: { id: workspaceId }, query: { path }, body: { text } });

        return true;
    }catch{
        return false;
    }
};

export const compile = async (workspaceId: string): Promise<CompileResult> => {
    try{
        return await call(workspaceRoutes.compile, { path: { id: workspaceId } });
    }catch{
        return UNREACHABLE;
    }
};
