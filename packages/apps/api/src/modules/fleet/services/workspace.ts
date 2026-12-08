import { runnerHub } from '@/modules/clusters/services/runner-hub';
import Workspace from '@/modules/workspaces/models/Workspace';
import { WorkspaceContainer, WorkspaceTarget } from '@science/contracts/runner/domain';
import { CompileResult, WorkspaceFile } from '@science/contracts/workspaces/domain';

const TEXT_MEDIA = 'text/';
const WORKSPACES = 'pipelines';

export const workspacePathOf = (pipelineId: string): string => `${WORKSPACES}/${pipelineId}`;

export class FleetWorkspace{
    #workspace: Workspace;

    constructor(workspace: Workspace){
        this.#workspace = workspace;
    }

    get id(): string{
        return this.#workspace.id;
    }

    start(): Promise<WorkspaceContainer>{
        const { image, cpuLimit, memoryGb } = this.#workspace;

        return runnerHub.call(this.#workspace.clusterId, { type: 'workspace.start', ...this.#target(), image, cpuLimit, memoryGb });
    }

    list(): Promise<WorkspaceFile[]>{
        return runnerHub.call(this.#workspace.clusterId, { type: 'files.list', ...this.#target() });
    }

    async readText(path: string): Promise<string | null>{
        const { mediaType, bytes } = await runnerHub.call(this.#workspace.clusterId, { type: 'files.read', ...this.#target(), path });

        return mediaType.startsWith(TEXT_MEDIA) ? new TextDecoder().decode(bytes) : null;
    }

    readBytes(path: string): Promise<{ mediaType: string; bytes: Uint8Array }>{
        return runnerHub.call(this.#workspace.clusterId, { type: 'files.read', ...this.#target(), path });
    }

    write(path: string, text: string): Promise<void>{
        return this.writeBytes(path, new TextEncoder().encode(text));
    }

    async writeBytes(path: string, bytes: Uint8Array): Promise<void>{
        await runnerHub.call(this.#workspace.clusterId, { type: 'files.write', ...this.#target(), path, bytes });
    }

    compile(): Promise<CompileResult>{
        return runnerHub.call(this.#workspace.clusterId, { type: 'compile', ...this.#target(), image: this.#workspace.image });
    }

    async pdf(): Promise<Uint8Array>{
        const { bytes } = await runnerHub.call(this.#workspace.clusterId, { type: 'compile.pdf', ...this.#target() });

        return bytes;
    }

    #target(): WorkspaceTarget{
        return { workspaceId: this.#workspace.id, directory: this.#workspace.path };
    }
}
