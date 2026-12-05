import { answerOf, channelUrl, handlersOf, streamsOf } from '@/link';
import { Binary } from '@pollium/readable-contracts/gateway';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('answering the api', () => {
    let root = '';
    let ledger = '';
    let directory = '';

    beforeEach(async () => {
        root = await mkdtemp(join(tmpdir(), 'science-machines-'));
        ledger = await mkdtemp(join(tmpdir(), 'science-ledger-'));
        directory = join(root, 'wre-revision');
        await mkdir(join(directory, 'paper'), { recursive: true });
        await writeFile(join(directory, 'paper/main.tex'), 'Old.');
    });

    afterEach(async () => {
        await rm(root, { recursive: true, force: true });
        await rm(ledger, { recursive: true, force: true });
    });

    const handlers = () => handlersOf({ root, ledger, prefix: 'science-machines-', runtime: null }, streamsOf(null, () => undefined));

    it('dials the channel on the api\'s own origin', () => {
        expect(channelUrl('https://science.pollium.io/api/')).toBe('wss://science.pollium.io/api/runner/live');
        expect(channelUrl('http://localhost:4330')).toBe('ws://localhost:4330/runner/live');
    });

    it('writes the bytes of a binary frame and answers with the file', async () => {
        const answer = await answerOf('files.write', handlers())({ workspaceId: 'w', directory, path: 'paper/main.tex' }, new TextEncoder().encode('New.'));

        expect(answer).toEqual({ path: 'paper/main.tex', size: 4, isText: true });
        expect(await readFile(join(directory, 'paper/main.tex'), 'utf8')).toBe('New.');
    });

    it('answers a read with the bytes in a binary frame', async () => {
        const answer = await answerOf('files.read', handlers())({ workspaceId: 'w', directory, path: 'paper/main.tex' });

        expect(answer).toBeInstanceOf(Binary);
        expect(answer).toMatchObject({ data: { mediaType: 'text/plain; charset=utf-8' } });
        expect(answer instanceof Binary ? new TextDecoder().decode(answer.bytes) : '').toBe('Old.');
    });

    it('refuses a request that does not fit the protocol', async () => {
        await expect(answerOf('files.write', handlers())({ workspaceId: 'w', directory, path: 'paper/main.tex' })).rejects.toMatchObject({ message: 'Runner::MalformedRequest:files.write' });
        await expect(answerOf('files.list', handlers())({ directory })).rejects.toMatchObject({ message: 'Runner::MalformedRequest:files.list' });
    });
});
