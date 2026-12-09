import manifest from '../package.json';
import { configDir, ledgerDir, loadCredential, saveCredential } from '@/config';
import { exchange } from '@/exchange';
import { factsOf } from '@/facts';
import { Machine, startRunner } from '@/link';
import { report, say } from '@/report';
import { detectRuntime } from '@/runtime';
import { mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const USAGE = `Usage:
  science-runner connect --api <url> --token <one-time token> [--root <dir>] [--no-start]
  science-runner [run] [--root <dir>]

connect trades the token from the Clusters page for this machine's credential,
keeps it in ${configDir()} and starts the runner, unless --no-start leaves that
to a service. run starts it again later.
Workspaces live under --root, ~/science by default.`;

const DEFAULT_ROOT = join(homedir(), 'science');
const DEFAULT_PREFIX = 'science-';
const USAGE_EXIT = 2;
const FAILURE_EXIT = 1;

const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
        api: { type: 'string' },
        token: { type: 'string' },
        root: { type: 'string' },
        prefix: { type: 'string' },
        'no-start': { type: 'boolean' },
        help: { type: 'boolean' }
    }
});

const usage = (code: number): never => {
    process.stdout.write(`${USAGE}\n`);
    process.exit(code);
};

const connect = async (machine: Machine) => {
    if(values.api === undefined || values.token === undefined) return usage(USAGE_EXIT);
    const granted = await exchange(values.api, values.token, await factsOf(machine.root, machine.runtime));
    const path = await saveCredential(configDir(), { api: values.api, ...granted });
    say(`connected as cluster ${granted.clusterId}, credential kept in ${path}`);
};

const main = async () => {
    const [command = 'run'] = positionals;
    if(values.help === true) usage(0);
    if(!['connect', 'run'].includes(command)) usage(USAGE_EXIT);
    const root = resolve(values.root ?? DEFAULT_ROOT);
    await mkdir(root, { recursive: true });
    const machine: Machine = { root, ledger: ledgerDir(), prefix: values.prefix ?? DEFAULT_PREFIX, runtime: await detectRuntime() };
    if(command === 'connect') await connect(machine);
    if(command === 'connect' && values['no-start'] === true) return;
    const { api, credential } = await loadCredential(configDir());
    const client = await startRunner({ ...machine, api, credential, version: manifest.version });
    report(client, () => process.exit(FAILURE_EXIT));
    for(const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => client.close());
};

main().catch((error: unknown) => {
    say(error instanceof Error ? error.message : String(error));
    process.exit(FAILURE_EXIT);
});
