import { isMissing } from '@/missing';
import { chmod, mkdir, readFile, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import typia from 'typia';

export interface StoredCredential{
    api: string;
    clusterId: string;
    credential: string;
}

const FILE = 'credential.json';
const WORKSPACES = 'workspaces';
const PRIVATE_DIR = 0o700;
const PRIVATE_FILE = 0o600;
const INDENT = 4;
const NOT_CONNECTED = 'this machine is not connected yet. Run science-runner connect --api <url> --token <token> with the command from the Clusters page.';

const parseStored = typia.json.createAssertParse<StoredCredential>();

export const configDir = (): string => process.env.RUNNER_CONFIG_DIR ?? join(process.env.XDG_CONFIG_HOME ?? join(homedir(), '.config'), 'science-runner');

export const ledgerDir = (): string => join(configDir(), WORKSPACES);

export const saveCredential = async (dir: string, stored: StoredCredential): Promise<string> => {
    const path = join(dir, FILE);
    await mkdir(dir, { recursive: true, mode: PRIVATE_DIR });
    await writeFile(path, JSON.stringify(stored, null, INDENT), { mode: PRIVATE_FILE });
    await chmod(path, PRIVATE_FILE);

    return path;
};

export const loadCredential = async (dir: string): Promise<StoredCredential> => {
    try{
        return parseStored(await readFile(join(dir, FILE), 'utf8'));
    }catch(error: unknown){
        if(isMissing(error)) throw new Error(NOT_CONNECTED);
        throw error;
    }
};
