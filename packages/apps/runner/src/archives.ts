import { Containers } from '@/containers';
import { isMissing } from '@/missing';
import { lastLineOf } from '@/process';
import { ARCHIVE_CHUNK_BYTES, ArchiveChunk, ArchivePart, ArchiveRange, ArchiveReceived, ArchiveTarget, PackedArchive, UnpackJob } from '@science/contracts/runner/domain';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { ChildProcessWithoutNullStreams } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, open, rm, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';

const TRANSFERS = '.transfers';
const ARCHIVE_ID = /^[A-Za-z0-9_-]+$/;
const PRIVATE_DIR = 0o700;
const PRIVATE_FILE = 0o600;

const finished = (child: ChildProcessWithoutNullStreams): Promise<void> => new Promise((done, fail) => {
    const lines: Buffer[] = [];
    child.stderr.on('data', (chunk: Buffer) => lines.push(chunk));
    child.once('error', (error) => fail(RunnerErrors.ContainerFailed(error.message)));
    child.once('close', (code) => {
        if(code === 0) done();
        else fail(RunnerErrors.ContainerFailed(lastLineOf(Buffer.concat(lines).toString('utf8'), 'tar')));
    });
});

const digestOf = async (file: string): Promise<string> => {
    const hash = createHash('sha256');
    await pipeline(createReadStream(file), async (source) => {
        for await (const chunk of source) hash.update(chunk);
    });

    return hash.digest('hex');
};

export class Archives{
    #dir: string;
    #containers: Containers;

    constructor(root: string, containers: Containers){
        this.#dir = join(resolve(root), TRANSFERS);
        this.#containers = containers;
    }

    async pack(child: ChildProcessWithoutNullStreams, { archive }: ArchiveTarget): Promise<PackedArchive>{
        const file = await this.#fileOf(archive);
        const hash = createHash('sha256');
        let size = 0;
        child.stdout.on('data', (chunk: Buffer) => {
            hash.update(chunk);
            size += chunk.length;
        });
        try{
            await Promise.all([pipeline(child.stdout, createWriteStream(file, { mode: PRIVATE_FILE })), finished(child)]);
        }catch(error: unknown){
            await rm(file, { force: true });
            throw error;
        }

        return { size, sha256: hash.digest('hex') };
    }

    async unpack({ archive, size, sha256, image }: UnpackJob, folder: string){
        const file = await this.#existingOf(archive);
        if((await stat(file)).size !== size || await digestOf(file) !== sha256) throw RunnerErrors.ArchiveCorrupt();
        await this.#containers.empty(folder, image);
        const child = this.#containers.unpacker(folder, image);
        await Promise.all([pipeline(createReadStream(file), child.stdin), finished(child)]);
    }

    async pull({ archive, offset }: ArchiveRange): Promise<ArchiveChunk>{
        const handle = await open(await this.#existingOf(archive), 'r');
        try{
            const buffer = new Uint8Array(ARCHIVE_CHUNK_BYTES);
            const { bytesRead } = await handle.read(buffer, 0, ARCHIVE_CHUNK_BYTES, offset);

            return { bytes: buffer.subarray(0, bytesRead) };
        }finally{
            await handle.close();
        }
    }

    async push({ archive, offset, bytes }: ArchivePart): Promise<ArchiveReceived>{
        const file = await this.#fileOf(archive);
        const held = offset === 0 ? 0 : (await this.#sizeOf(file));
        if(held !== offset) throw RunnerErrors.MalformedRequest('offset');
        const handle = await open(file, offset === 0 ? 'w' : 'r+', PRIVATE_FILE);
        try{
            await handle.write(bytes, 0, bytes.length, offset);
        }finally{
            await handle.close();
        }

        return { size: offset + bytes.length };
    }

    async drop({ archive }: ArchiveTarget): Promise<ArchiveTarget>{
        await rm(await this.#fileOf(archive), { force: true });

        return { archive };
    }

    async #fileOf(archive: string): Promise<string>{
        if(!ARCHIVE_ID.test(archive)) throw RunnerErrors.MalformedRequest('archive');
        await mkdir(this.#dir, { recursive: true, mode: PRIVATE_DIR });

        return join(this.#dir, `${archive}.tar.gz`);
    }

    async #existingOf(archive: string): Promise<string>{
        const file = await this.#fileOf(archive);
        await this.#sizeOf(file);

        return file;
    }

    async #sizeOf(file: string): Promise<number>{
        try{
            return (await stat(file)).size;
        }catch(error: unknown){
            if(isMissing(error)) throw RunnerErrors.ArchiveMissing();
            throw error;
        }
    }
}
