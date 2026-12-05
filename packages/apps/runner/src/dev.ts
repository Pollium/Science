import manifest from '../package.json';
import { ledgerDir } from '@/config';
import { startRunner } from '@/link';
import { report, say } from '@/report';
import { detectRuntime } from '@/runtime';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const CHECKOUT = fileURLToPath(new URL('../../../../', import.meta.url));
const ENV = join(CHECKOUT, '.env');
const ROOT = join(CHECKOUT, 'deploy/workspace');
const DEFAULT_PORT = '4300';
const DEFAULT_PREFIX = 'science-';
const RETRY_MS = 10_000;
const FAILURE_EXIT = 1;

if(existsSync(ENV)) process.loadEnvFile(ENV);

const credential = process.env.RUNNER_CREDENTIAL ?? '';
if(credential === ''){
    say('set RUNNER_CREDENTIAL in the root .env to any long random string, then sign in once so the sample lab trusts it');
    process.exit(FAILURE_EXIT);
}

const client = await startRunner({
    api: process.env.RUNNER_API_URL ?? `http://localhost:${process.env.API_PORT ?? DEFAULT_PORT}`,
    credential,
    root: ROOT,
    ledger: ledgerDir(),
    prefix: process.env.RUNNER_CONTAINER_PREFIX ?? DEFAULT_PREFIX,
    runtime: await detectRuntime(),
    version: manifest.version
});

report(client, () => {
    say(`no sample lab holds RUNNER_CREDENTIAL yet; sign in at the web, trying again in ${RETRY_MS / 1_000} s`);
    setTimeout(() => client.reconnect(), RETRY_MS);
});
