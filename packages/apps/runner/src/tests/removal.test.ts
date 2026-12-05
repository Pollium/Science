import { WorkspaceFiles } from '@/files';
import { Ledger } from '@/ledger';
import { answerOf, handlersOf, streamsOf } from '@/link';
import { ran } from '@/process';
import { detectRuntime } from '@/runtime';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const IMAGE = 'science-workspace:dev';
const PREFIX = 'science-removal-test-';
const SPEC_LIMITS = { image: IMAGE, cpuLimit: 1, memoryGb: 1 };

const runtime = await detectRuntime();
const hasImage = runtime !== null && (await ran(runtime.command, ['image', 'inspect', IMAGE])).isOk;

describe('removing a workspace', () => {
    let root = '';
    let config = '';
    let ledger = '';
    let outside = '';
    let files = new WorkspaceFiles(tmpdir(), new Ledger(tmpdir()));

    beforeEach(async () => {
        root = await mkdtemp(join(tmpdir(), 'science-removal-'));
        config = await mkdtemp(join(tmpdir(), 'science-config-'));
        ledger = join(config, 'workspaces');
        outside = await mkdtemp(join(tmpdir(), 'science-outside-'));
        await mkdir(join(root, 'demo/paper'), { recursive: true });
        await writeFile(join(root, 'demo/paper/main.tex'), '\\documentclass{article}');
        await writeFile(join(outside, 'notes.txt'), 'kept');
        await writeFile(join(config, 'credential.json'), '{}');
        files = new WorkspaceFiles(root, new Ledger(ledger));
    });

    afterEach(async () => {
        for(const folder of [root, config, outside]) await rm(folder, { recursive: true, force: true });
    });

    const remove = (workspaceId: string, directory: string) => answerOf('workspace.remove', handlersOf({ root, ledger, prefix: PREFIX, runtime: null }, streamsOf(null, () => undefined)))({ workspaceId, directory, image: IMAGE });

    it('deletes the folder the runner made for the workspace, and answers again once it is gone', async () => {
        const made = await files.prepare({ workspaceId: 'w1', directory: 'pipelines/p1' });
        await files.write({ workspaceId: 'w1', directory: 'pipelines/p1', path: 'paper/sections/results.tex', bytes: new TextEncoder().encode('Results.') });

        expect(await remove('w1', 'pipelines/p1')).toEqual({ name: `${PREFIX}w1`, directory: made });
        expect(existsSync(made)).toBe(false);
        expect(await readdir(ledger)).toEqual([]);
        expect(await remove('w1', 'pipelines/p1')).toEqual({ name: `${PREFIX}w1`, directory: null });
        expect(await readdir(join(root, 'pipelines'))).toEqual([]);
    });

    it('refuses a folder outside the root, however the path reaches it', async () => {
        await symlink(outside, join(root, 'escape'));

        for(const directory of ['../elsewhere', outside, 'escape', root]){
            await expect(remove('w1', directory)).rejects.toMatchObject({ message: 'Runner::OutsideRoot' });
        }
        expect(await readFile(join(outside, 'notes.txt'), 'utf8')).toBe('kept');
    });

    it('refuses a folder it did not make, such as a sample project it was pointed at', async () => {
        const sample = await files.prepare({ workspaceId: 'ws-ptm', directory: join(root, 'demo') });
        await files.prepare({ workspaceId: 'w1', directory: 'pipelines/p1' });

        await expect(remove('ws-ptm', sample)).rejects.toMatchObject({ message: 'Runner::ForeignFolder' });
        await expect(remove('ws-ptm', 'demo')).rejects.toMatchObject({ message: 'Runner::ForeignFolder' });
        await expect(remove('w2', 'pipelines/p1')).rejects.toMatchObject({ message: 'Runner::ForeignFolder' });
        await expect(remove('w1', 'pipelines')).rejects.toMatchObject({ message: 'Runner::ForeignFolder' });
        expect(await readFile(join(root, 'demo/paper/main.tex'), 'utf8')).toBe('\\documentclass{article}');
        expect(existsSync(join(root, 'pipelines/p1'))).toBe(true);
    });

    it('refuses a workspace id that could name a file outside its ledger', async () => {
        await files.prepare({ workspaceId: 'w1', directory: 'pipelines/p1' });

        await expect(remove('../credential', 'pipelines/p1')).rejects.toMatchObject({ message: 'Runner::MalformedRequest:workspaceId' });
        expect(await readFile(join(config, 'credential.json'), 'utf8')).toBe('{}');
    });
});

describe.runIf(hasImage)('removing a workspace with its container', () => {
    const workspaceId = `removal-${process.pid}`;
    const name = `${PREFIX}${workspaceId}`;
    let root = '';
    let ledger = '';

    beforeAll(async () => {
        root = await mkdtemp(join(tmpdir(), 'science-removal-'));
        ledger = await mkdtemp(join(tmpdir(), 'science-ledger-'));
    });

    afterAll(async () => {
        if(runtime !== null) await ran(runtime.command, ['rm', '-f', name]);
        for(const folder of [root, ledger]) await rm(folder, { recursive: true, force: true });
    });

    it('removes the container and the folder, files the container wrote as root included', async () => {
        const handlers = handlersOf({ root, ledger, prefix: PREFIX, runtime }, streamsOf(runtime, () => undefined));
        const target = { workspaceId, directory: `pipelines/${workspaceId}` };
        await answerOf('workspace.start', handlers)({ ...target, ...SPEC_LIMITS });
        const wrote = runtime === null ? null : await ran(runtime.command, ['exec', '--user', 'root', name, 'sh', '-c', 'mkdir -p /workspace/build/lammps && echo out > /workspace/build/lammps/log.lammps && chmod 700 /workspace/build/lammps']);

        expect(wrote?.isOk).toBe(true);
        expect(await answerOf('workspace.remove', handlers)({ ...target, image: IMAGE })).toEqual({ name, directory: join(root, 'pipelines', workspaceId) });
        expect(runtime === null ? true : (await ran(runtime.command, ['inspect', '--type', 'container', name])).isOk).toBe(false);
        expect(existsSync(join(root, 'pipelines', workspaceId))).toBe(false);
    });
});
