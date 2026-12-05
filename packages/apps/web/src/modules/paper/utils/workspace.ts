import { parsed } from '@/shared/utils/json';
import { CompileResult, WorkspaceFile } from '@science/contracts/workspaces/domain';
import typia from 'typia';

const BASE = '/workspace-api';

const parseFiles = typia.json.createIsParse<WorkspaceFile[]>();
const parseResult = typia.json.createIsParse<CompileResult>();

const UNREACHABLE: CompileResult = { isOk: false, seconds: 0, errors: [{ file: '', line: 0, message: 'The workspace did not answer.' }] };

const pathQuery = (path: string): string => `path=${encodeURIComponent(path)}`;

export const fileUrl = (pipelineId: string, path: string): string => `${BASE}/${pipelineId}/file?${pathQuery(path)}`;

export const pdfUrl = (pipelineId: string, version: number): string => `${BASE}/${pipelineId}/pdf?v=${version}`;

export const filesOf = async (pipelineId: string): Promise<WorkspaceFile[] | null> => {
    try{
        const response = await fetch(`${BASE}/${pipelineId}/files`);
        if(!response.ok) return null;

        return parsed(parseFiles, await response.text());
    }catch{
        return null;
    }
};

export const readText = async (pipelineId: string, path: string): Promise<string | null> => {
    try{
        const response = await fetch(fileUrl(pipelineId, path));

        return response.ok ? await response.text() : null;
    }catch{
        return null;
    }
};

export const writeText = async (pipelineId: string, path: string, text: string): Promise<boolean> => {
    try{
        const response = await fetch(fileUrl(pipelineId, path), { method: 'PUT', body: text });

        return response.ok;
    }catch{
        return false;
    }
};

export const compile = async (pipelineId: string): Promise<CompileResult> => {
    try{
        const response = await fetch(`${BASE}/${pipelineId}/compile`, { method: 'POST' });

        return parsed(parseResult, await response.text()) ?? UNREACHABLE;
    }catch{
        return UNREACHABLE;
    }
};
