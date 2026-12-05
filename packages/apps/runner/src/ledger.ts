import { isMissing } from '@/missing';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import typia from 'typia';

interface MadeFolder{
    directory: string;
}

const WORKSPACE_ID = /^[A-Za-z0-9_-]+$/;
const PRIVATE_DIR = 0o700;
const PRIVATE_FILE = 0o600;

const parseMade = typia.json.createAssertParse<MadeFolder>();

export class Ledger{
    #dir: string;

    constructor(dir: string){
        this.#dir = dir;
    }

    async record(workspaceId: string, directory: string){
        const file = this.#fileOf(workspaceId);
        await mkdir(this.#dir, { recursive: true, mode: PRIVATE_DIR });
        await writeFile(file, JSON.stringify({ directory }), { mode: PRIVATE_FILE });
    }

    async folderOf(workspaceId: string): Promise<string | null>{
        try{
            return parseMade(await readFile(this.#fileOf(workspaceId), 'utf8')).directory;
        }catch(error: unknown){
            if(isMissing(error)) return null;
            throw error;
        }
    }

    async forget(workspaceId: string){
        await rm(this.#fileOf(workspaceId), { force: true });
    }

    #fileOf(workspaceId: string): string{
        if(!WORKSPACE_ID.test(workspaceId)) throw RunnerErrors.MalformedRequest('workspaceId');

        return join(this.#dir, `${workspaceId}.json`);
    }
}
