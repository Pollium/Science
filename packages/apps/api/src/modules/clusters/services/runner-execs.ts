import { runnerHub } from '@/modules/clusters/services/runner-hub';
import { Connection } from '@pollium/readable/gateway/Connection';
import { RuntimeError } from '@pollium/readable-contracts/errors';
import { ExecExit, ExecOutput, ExecSpec, ExecStarted } from '@science/contracts/runner/domain';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { CommandEnd } from '@science/contracts/terminals/domain';

export interface ExecListener{
    output(frame: ExecOutput): void;
    exit(exitCode: number | null, end: CommandEnd): void;
}

interface Watched{
    clusterId: string;
    connection: Connection | null;
    droppedAt: number;
    listener: ExecListener;
}

const EXEC_MISSING = RunnerErrors.ExecMissing().message;

export const isExecMissing = (error: unknown): boolean => error instanceof RuntimeError && error.message === EXEC_MISSING;

export class RunnerExecs{
    #watched = new Map<string, Watched>();

    async start(clusterId: string, spec: ExecSpec, listener: ExecListener): Promise<ExecStarted>{
        this.#watched.set(spec.execId, { clusterId, connection: runnerHub.linkOf(clusterId), droppedAt: 0, listener });
        try{
            return await runnerHub.call(clusterId, { type: 'exec.start', ...spec });
        }catch(error: unknown){
            this.#watched.delete(spec.execId);
            throw error;
        }
    }

    isWatching(execId: string): boolean{
        return this.#watched.has(execId);
    }

    adopt(execId: string, clusterId: string, connection: Connection, listener: ExecListener){
        this.#watched.set(execId, { clusterId, connection, droppedAt: 0, listener });
    }

    rebind(connection: Connection, clusterIds: string[], execIds: string[]){
        const alive = new Set(execIds);
        for(const [execId, watched] of this.#watched){
            if(!clusterIds.includes(watched.clusterId) || watched.connection === connection) continue;
            if(alive.has(execId)) this.#watched.set(execId, { ...watched, connection, droppedAt: 0 });
            else this.#end(execId, watched, null, 'offline');
        }
    }

    endReported(clusterIds: string[], ended: ExecExit[]){
        for(const { execId, exitCode, cause } of ended){
            const watched = this.#watched.get(execId);
            if(watched !== undefined && clusterIds.includes(watched.clusterId)) this.#end(execId, watched, exitCode, cause);
        }
    }

    endOrphans(afterMs: number){
        const now = Date.now();
        for(const [execId, watched] of this.#watched){
            if(watched.connection === null && now - watched.droppedAt >= afterMs) this.#end(execId, watched, null, 'offline');
        }
    }

    async kill(clusterId: string, execId: string){
        try{
            await runnerHub.call(clusterId, { type: 'exec.kill', execId });
        }catch(error: unknown){
            const watched = this.#watched.get(execId);
            if(!isExecMissing(error) || watched === undefined) throw error;
            this.#end(execId, watched, null, 'killed');
        }
    }

    output(connection: Connection, frame: ExecOutput){
        this.#of(connection, frame.execId)?.listener.output(frame);
    }

    exited(connection: Connection, { execId, exitCode, cause }: ExecExit){
        const watched = this.#of(connection, execId);
        if(watched !== undefined) this.#end(execId, watched, exitCode, cause);
    }

    dropped(connection: Connection){
        for(const [execId, watched] of this.#watched){
            if(watched.connection === connection) this.#watched.set(execId, { ...watched, connection: null, droppedAt: Date.now() });
        }
    }

    #of(connection: Connection, execId: string): Watched | undefined{
        const watched = this.#watched.get(execId);

        return watched?.connection === connection ? watched : undefined;
    }

    #end(execId: string, watched: Watched, exitCode: number | null, end: CommandEnd){
        this.#watched.delete(execId);
        watched.listener.exit(exitCode, end);
    }
}

export const runnerExecs = new RunnerExecs();
