import { answerOf, channelUrl, handlersOf, pushOf, streamsOf, watchStuck } from '@/link';
import { GatewayClient } from '@pollium/readable/gateway/client';
import { ExecExit } from '@science/contracts/runner/domain';
import { Binary } from '@pollium/readable-contracts/gateway';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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

    it('keeps the exit of a command that ends while the api is away, for the next connection', () => {
        let isOpen = false;
        const client = { send: () => isOpen } as unknown as GatewayClient;
        const missed: ExecExit[] = [];
        const push = pushOf(client, missed);
        push('exec.output', { execId: 'a', stream: 'stdout', bytes: new Uint8Array([65]) });
        push('exec.exit', { execId: 'a', exitCode: 0, cause: 'exit' });
        isOpen = true;
        push('exec.exit', { execId: 'b', exitCode: 1, cause: 'exit' });

        expect(missed).toEqual([{ execId: 'a', exitCode: 0, cause: 'exit' }]);
    });

    it('dials again when the link has been reconnecting for a minute without opening', () => {
        vi.useFakeTimers();
        let clock = 0;
        let status = 'reconnecting';
        const reconnect = vi.fn();
        const client = { get status(){ return status; }, onStatus: () => () => undefined, reconnect } as unknown as GatewayClient;
        const timer = watchStuck(client, () => clock);
        clock = 45_000;
        vi.advanceTimersByTime(45_000);
        expect(reconnect).not.toHaveBeenCalled();
        clock = 75_000;
        vi.advanceTimersByTime(30_000);
        expect(reconnect).toHaveBeenCalledTimes(1);
        status = 'open';
        clock = 300_000;
        vi.advanceTimersByTime(240_000);
        expect(reconnect).toHaveBeenCalledTimes(1);
        clearInterval(timer);
        vi.useRealTimers();
    });
});
