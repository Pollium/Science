import { runnerHub } from '@/modules/clusters/services/runner-hub';
import Workspace from '@/modules/workspaces/models/Workspace';
import { rewritten } from '@/modules/workspaces/services/writer';
import { findOrThrow } from '@pollium/readable/database/queries';
import { RawResponse } from '@pollium/readable/http/responses';
import { GatewayErrors, RuntimeError, baseCodeOf } from '@pollium/readable-contracts/errors';
import { WorkspaceSpec, WorkspaceTarget } from '@science/contracts/runner/domain';
import { CompileResult, RewriteRequest, Workspace as WorkspaceView, WorkspaceEntry, WorkspaceFile } from '@science/contracts/workspaces/domain';
import { WorkspaceErrors } from '@science/contracts/workspaces/errors';

const OK = 200;
const NOT_STORED = { 'Cache-Control': 'no-store' };
const PDF = 'application/pdf';
const TEXT = 'text/plain; charset=utf-8';

const viewOf = (workspace: Workspace): WorkspaceView => ({
    id: workspace.id,
    pipelineId: workspace.pipelineId,
    clusterId: workspace.clusterId,
    image: workspace.image,
    path: workspace.path,
    editorUrl: workspace.editorUrl,
    cpuLimit: workspace.cpuLimit,
    memoryGb: workspace.memoryGb,
    tools: workspace.tools
});

const targetOf = (workspace: Workspace): WorkspaceTarget => ({ workspaceId: workspace.id, directory: workspace.path });

export const specOf = (workspace: Workspace): WorkspaceSpec => ({ ...targetOf(workspace), image: workspace.image, cpuLimit: workspace.cpuLimit, memoryGb: workspace.memoryGb });

const UNKNOWN_CALL = `${GatewayErrors.domain}::UnknownMessageType`;

const isUnknownCall = (error: unknown): boolean => error instanceof RuntimeError && baseCodeOf(error.message) === UNKNOWN_CALL;

export const entriesIn = (files: WorkspaceFile[], asked: string): WorkspaceEntry[] => {
    const folder = asked.replace(/^\/+|\/+$/g, '');
    const prefix = folder === '' ? '' : `${folder}/`;
    const entries = new Map<string, WorkspaceEntry>();
    for(const file of files.filter((each) => each.path.startsWith(prefix))){
        const [name = '', ...rest] = file.path.slice(prefix.length).split('/');
        const path = `${prefix}${name}`;
        entries.set(path, rest.length === 0 ? { ...file, isFolder: false } : { path, size: 0, isText: false, isFolder: true });
    }

    return [...entries.values()].sort((left, right) => Number(right.isFolder) - Number(left.isFolder) || left.path.localeCompare(right.path));
};

export default class WorkspaceService{
    async read(labId: string, id: string): Promise<WorkspaceView>{
        return viewOf(await this.#owned(labId, id));
    }

    async files(labId: string, id: string): Promise<WorkspaceFile[]>{
        const workspace = await this.#owned(labId, id);

        return runnerHub.call(workspace.clusterId, { type: 'files.list', ...targetOf(workspace) });
    }

    async entries(labId: string, id: string, folder: string): Promise<WorkspaceEntry[]>{
        const workspace = await this.#owned(labId, id);
        try{
            return await runnerHub.call(workspace.clusterId, { type: 'files.dir', ...targetOf(workspace), folder });
        }catch(error: unknown){
            if(!isUnknownCall(error)) throw error;
        }

        return entriesIn(await runnerHub.call(workspace.clusterId, { type: 'files.list', ...targetOf(workspace) }), folder);
    }

    async file(labId: string, id: string, path: string): Promise<RawResponse>{
        const workspace = await this.#owned(labId, id);
        const { mediaType, bytes } = await runnerHub.call(workspace.clusterId, { type: 'files.read', ...targetOf(workspace), path });

        return new RawResponse(bytes, mediaType, OK, NOT_STORED);
    }

    async write(labId: string, id: string, path: string, text: string): Promise<void>{
        const workspace = await this.#owned(labId, id);
        await runnerHub.call(workspace.clusterId, { type: 'files.write', ...targetOf(workspace), path, bytes: new TextEncoder().encode(text) });
    }

    async compile(labId: string, id: string): Promise<CompileResult>{
        const workspace = await this.#owned(labId, id);

        return runnerHub.call(workspace.clusterId, { type: 'compile', ...targetOf(workspace), image: workspace.image });
    }

    async pdf(labId: string, id: string): Promise<RawResponse>{
        const workspace = await this.#owned(labId, id);
        const { bytes } = await runnerHub.call(workspace.clusterId, { type: 'compile.pdf', ...targetOf(workspace) });

        return new RawResponse(bytes, PDF, OK, NOT_STORED);
    }

    async rewrite(labId: string, id: string, input: RewriteRequest): Promise<RawResponse>{
        await this.#owned(labId, id);

        return new RawResponse(await rewritten(labId, input), TEXT, OK, NOT_STORED);
    }

    #owned(labId: string, id: string): Promise<Workspace>{
        return findOrThrow(Workspace, { id, labId }, WorkspaceErrors.NotFound);
    }
}
