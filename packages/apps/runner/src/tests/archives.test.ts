import { answerOf, handlersOf, streamsOf } from '@/link';
import { ran } from '@/process';
import { detectRuntime } from '@/runtime';
import { ARCHIVE_CHUNK_BYTES, RunnerCall, RunnerInput, RunnerOutput } from '@science/contracts/runner/domain';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';

const IMAGE = 'science-workspace:dev';
const PREFIX = 'science-archives-test-';

const runtime = await detectRuntime();
const hasImage = runtime !== null && (await ran(runtime.command, ['image', 'inspect', IMAGE])).isOk;

describe('moving an archive between machines', () => {
    let root = '';
    let config = '';
    let handlers = handlersOf({ root, ledger: config, prefix: PREFIX, runtime: null }, streamsOf(null, () => undefined));

    beforeEach(async () => {
        root = await mkdtemp(join(tmpdir(), 'science-archives-'));
        config = await mkdtemp(join(tmpdir(), 'science-config-'));
        handlers = handlersOf({ root, ledger: join(config, 'workspaces'), prefix: PREFIX, runtime: null }, streamsOf(null, () => undefined));
    });

    afterEach(async () => {
        for(const folder of [root, config]) await rm(folder, { recursive: true, force: true });
    });

    const call = <T extends RunnerCall>(type: T, input: RunnerInput<T>) => answerOf(type, handlers)(input) as Promise<RunnerOutput<T>>;

    const pulled = async (archive: string, offset: number): Promise<Buffer> => Buffer.from((await call('archive.pull', { archive, offset })).bytes);

    it('keeps the parts in order and gives them back in chunks', async () => {
        const first = new Uint8Array(ARCHIVE_CHUNK_BYTES).fill(1);
        const second = new Uint8Array(10).fill(2);

        expect(await call('archive.push', { archive: 'a1', offset: 0, bytes: first })).toEqual({ size: ARCHIVE_CHUNK_BYTES });
        expect(await call('archive.push', { archive: 'a1', offset: ARCHIVE_CHUNK_BYTES, bytes: second })).toEqual({ size: ARCHIVE_CHUNK_BYTES + 10 });
        expect((await call('archive.pull', { archive: 'a1', offset: 0 })).bytes).toEqual(first);
        expect((await call('archive.pull', { archive: 'a1', offset: ARCHIVE_CHUNK_BYTES })).bytes).toEqual(second);
        expect((await call('archive.pull', { archive: 'a1', offset: ARCHIVE_CHUNK_BYTES + 10 })).bytes).toEqual(new Uint8Array());
    });

    it('puts parts together whatever order they arrive in', async () => {
        const parts = [new Uint8Array(ARCHIVE_CHUNK_BYTES).fill(1), new Uint8Array(ARCHIVE_CHUNK_BYTES).fill(2), new Uint8Array(7).fill(3)];
        for(const index of [2, 0, 1]) await call('archive.push', { archive: 'a1', offset: index * ARCHIVE_CHUNK_BYTES, bytes: parts[index] ?? new Uint8Array() });

        expect(Buffer.concat([...Array(3).keys()].map((index) => Buffer.from(parts[index] ?? new Uint8Array())))).toEqual(Buffer.concat([await pulled('a1', 0), await pulled('a1', ARCHIVE_CHUNK_BYTES), await pulled('a1', 2 * ARCHIVE_CHUNK_BYTES)]));
    });

    it('refuses an unknown archive and an id that names a path', async () => {
        await call('archive.push', { archive: 'a1', offset: 0, bytes: new Uint8Array(4) });

        await expect(call('archive.pull', { archive: 'missing', offset: 0 })).rejects.toMatchObject({ message: 'Runner::ArchiveMissing' });
        await expect(call('archive.pull', { archive: '../credential', offset: 0 })).rejects.toMatchObject({ message: 'Runner::MalformedRequest:archive' });
    });

    it('forgets an archive once it is dropped, and a second drop is harmless', async () => {
        await call('archive.push', { archive: 'a1', offset: 0, bytes: new Uint8Array(4) });
        await call('archive.drop', { archive: 'a1' });
        await call('archive.drop', { archive: 'a1' });

        await expect(call('archive.pull', { archive: 'a1', offset: 0 })).rejects.toMatchObject({ message: 'Runner::ArchiveMissing' });
    });

    it('will not unpack bytes that are not the ones that were packed, and keeps what the folder holds', async () => {
        const target = { workspaceId: 'w1', directory: 'pipelines/p1' };
        await call('workspace.start', { ...target, image: IMAGE, cpuLimit: 1, memoryGb: 1 }).catch(() => undefined);
        await writeFile(join(root, 'pipelines/p1/kept.txt'), 'kept');
        await call('archive.push', { archive: 'a1', offset: 0, bytes: new TextEncoder().encode('not a tar') });

        await expect(call('workspace.unpack', { ...target, archive: 'a1', size: 9, sha256: '0'.repeat(64), image: IMAGE })).rejects.toMatchObject({ message: 'Runner::ArchiveCorrupt' });
        expect(await readFile(join(root, 'pipelines/p1/kept.txt'), 'utf8')).toBe('kept');
    });

    it('will not unpack into a folder it did not make, such as a sample project it was pointed at', async () => {
        await mkdir(join(root, 'demo'));
        await writeFile(join(root, 'demo/main.tex'), 'sample');
        await call('archive.push', { archive: 'a1', offset: 0, bytes: new TextEncoder().encode('x') });

        await expect(call('workspace.unpack', { workspaceId: 'w1', directory: 'demo', archive: 'a1', size: 1, sha256: '0'.repeat(64), image: IMAGE })).rejects.toMatchObject({ message: 'Runner::ForeignFolder' });
        expect(await readFile(join(root, 'demo/main.tex'), 'utf8')).toBe('sample');
    });
});

describe.runIf(hasImage)('moving a workspace with its container', () => {
    const workspaceId = `archives-${process.pid}`;
    const name = `${PREFIX}${workspaceId}`;
    const target = { workspaceId, directory: `pipelines/${workspaceId}` };
    let from = '';
    let to = '';
    let config = '';
    let destination = handlersOf({ root: tmpdir(), ledger: tmpdir(), prefix: PREFIX, runtime: null }, streamsOf(null, () => undefined));

    afterAll(async () => {
        if(runtime !== null) await ran(runtime.command, ['rm', '-f', name]);
        await answerOf('workspace.remove', destination)({ ...target, image: IMAGE }).catch(() => undefined);
        for(const folder of [from, to, config]) await rm(folder, { recursive: true, force: true });
    });

    const machine = (root: string) => handlersOf({ root, ledger: join(config, root.split('/').at(-1) ?? 'ledger'), prefix: PREFIX, runtime }, streamsOf(runtime, () => undefined));

    it('carries hidden files and files the container wrote as root, and lets the source go afterwards', async () => {
        from = await mkdtemp(join(tmpdir(), 'science-from-'));
        to = await mkdtemp(join(tmpdir(), 'science-to-'));
        config = await mkdtemp(join(tmpdir(), 'science-config-'));
        const source = machine(from);
        destination = machine(to);
        await answerOf('workspace.start', source)({ ...target, image: IMAGE, cpuLimit: 1, memoryGb: 1 });
        const wrote = runtime === null ? null : await ran(runtime.command, ['exec', '--user', 'root', name, 'sh', '-c', 'mkdir -p /workspace/analysis /workspace/.cache && echo frames > /workspace/analysis/dump.lammpstrj && echo hidden > /workspace/.cache/token && chmod -R go-rwx /workspace/analysis /workspace/.cache']);
        expect(wrote?.isOk).toBe(true);

        const packed = await answerOf('workspace.pack', source)({ ...target, archive: 'move1', image: IMAGE }) as RunnerOutput<'workspace.pack'>;
        let offset = 0;
        for(;;){
            const { bytes } = await answerOf('archive.pull', source)({ archive: 'move1', offset }) as RunnerOutput<'archive.pull'>;
            if(bytes.length === 0) break;
            await answerOf('archive.push', destination)({ archive: 'move1', offset, bytes });
            offset += bytes.length;
        }
        await answerOf('workspace.unpack', destination)({ ...target, archive: 'move1', ...packed, image: IMAGE });

        const read = (path: string) => runtime === null ? null : ran(runtime.command, ['run', '--rm', '--user', 'root', '--entrypoint', 'cat', '-v', `${join(to, target.directory)}:/workspace:ro`, IMAGE, path]);
        expect(offset).toBe(packed.size);
        expect((await read('/workspace/analysis/dump.lammpstrj'))?.stdout).toBe('frames\n');
        expect((await read('/workspace/.cache/token'))?.stdout).toBe('hidden\n');
        expect((await answerOf('workspace.remove', source)({ ...target, image: IMAGE }) as RunnerOutput<'workspace.remove'>).directory).toBe(join(from, target.directory));
        expect(await readdir(join(from, 'pipelines'))).toEqual([]);
    }, 120_000);
});
