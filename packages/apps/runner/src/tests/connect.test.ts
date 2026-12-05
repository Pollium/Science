import { configDir, loadCredential, saveCredential } from '@/config';
import { ExchangeError, exchange } from '@/exchange';
import { FACTS } from '@/tests/fixtures';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import { createServer, Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';

const CREDENTIAL = { clusterId: '0193a4c2-7b1e-7c3d-9f00-4a5b6c7d8e9f', credential: 'scr_granted' };
const FILE_MODE = 0o777;

const apiAnswering = (status: number, body: object): Promise<{ server: Server; url: string; asked: string[] }> => new Promise((done) => {
    const asked: string[] = [];
    const server = createServer((request, response) => {
        let text = '';
        request.on('data', (chunk: Buffer) => {
            text += chunk.toString();
        });
        request.on('end', () => {
            asked.push(`${request.method} ${request.url} ${text}`);
            response.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(body));
        });
    });
    server.listen(0, '127.0.0.1', () => {
        const address = server.address();
        done({ server, url: typeof address === 'object' && address !== null ? `http://127.0.0.1:${address.port}/` : '', asked });
    });
});

describe('connecting a machine', () => {
    const servers: Server[] = [];
    const folders: string[] = [];

    afterEach(async () => {
        for(const server of servers.splice(0)) server.close();
        for(const folder of folders.splice(0)) await rm(folder, { recursive: true, force: true });
        vi.unstubAllEnvs();
    });

    it('trades the token and the machine\'s facts for a credential', async () => {
        const api = await apiAnswering(201, { data: CREDENTIAL });
        servers.push(api.server);
        const granted = await exchange(api.url, 'sct_once', FACTS);

        expect(granted).toEqual(CREDENTIAL);
        expect(api.asked).toEqual([`POST /runner/credentials ${JSON.stringify({ token: 'sct_once', facts: FACTS })}`]);
    });

    it('passes on the api\'s refusal', async () => {
        const api = await apiAnswering(401, { error: 'Cluster::InvalidToken' });
        servers.push(api.server);

        await expect(exchange(api.url, 'sct_spent', FACTS)).rejects.toEqual(new ExchangeError('Cluster::InvalidToken'));
    });

    it('keeps the credential where only this user can read it', async () => {
        const folder = await mkdtemp(join(tmpdir(), 'science-machines-'));
        folders.push(folder);
        vi.stubEnv('RUNNER_CONFIG_DIR', join(folder, 'science-runner'));
        const path = await saveCredential(configDir(), { api: 'http://localhost:4330', ...CREDENTIAL });

        expect((await stat(path)).mode & FILE_MODE).toBe(0o600);
        expect((await stat(configDir())).mode & FILE_MODE).toBe(0o700);
        expect(await loadCredential(configDir())).toEqual({ api: 'http://localhost:4330', ...CREDENTIAL });
    });
});
