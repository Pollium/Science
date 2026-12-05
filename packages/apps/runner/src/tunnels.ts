import { Push } from '@/push';
import { ContainerRuntime } from '@/runtime';
import { TunnelData, TunnelSpec, TunnelTarget } from '@science/contracts/runner/domain';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { ChildProcessByStdio, spawn } from 'node:child_process';
import { Readable, Writable } from 'node:stream';

type Relay = ChildProcessByStdio<Writable, Readable, null>;

const EDITOR_PORT = 8443;
const EDITOR_WAIT_SECONDS = 30;
const RETRY_SECONDS = 0.2;
const CHUNK_BYTES = 65_536;

const RELAY = [
    'import os, socket, sys, threading, time',
    `deadline = time.monotonic() + ${EDITOR_WAIT_SECONDS}`,
    'while True:',
    '    try:',
    `        upstream = socket.create_connection(("127.0.0.1", ${EDITOR_PORT}))`,
    '        break',
    '    except OSError:',
    '        if time.monotonic() > deadline:',
    '            raise',
    `        time.sleep(${RETRY_SECONDS})`,
    'def forward():',
    '    while True:',
    `        chunk = os.read(0, ${CHUNK_BYTES})`,
    '        if not chunk:',
    '            break',
    '        upstream.sendall(chunk)',
    '    upstream.shutdown(socket.SHUT_WR)',
    'threading.Thread(target=forward, daemon=True).start()',
    'while True:',
    `    chunk = upstream.recv(${CHUNK_BYTES})`,
    '    if not chunk:',
    '        break',
    '    sys.stdout.buffer.write(chunk)',
    '    sys.stdout.buffer.flush()'
].join('\n');

export class Tunnels{
    #runtime: ContainerRuntime | null;
    #push: Push;
    #open = new Map<string, Relay>();

    constructor(runtime: ContainerRuntime | null, push: Push){
        this.#runtime = runtime;
        this.#push = push;
    }

    open({ tunnelId }: TunnelSpec, container: string): TunnelTarget{
        if(this.#runtime === null) throw RunnerErrors.NoRuntime();
        if(this.#open.has(tunnelId)) throw RunnerErrors.MalformedRequest('tunnel.open');
        const relay = spawn(this.#runtime.command, ['exec', '-i', container, 'python3', '-c', RELAY], { stdio: ['pipe', 'pipe', 'ignore'] });
        this.#open.set(tunnelId, relay);
        relay.stdout.on('data', (bytes: Buffer) => this.#push('tunnel.data', { tunnelId, bytes }));
        relay.stdin.on('error', () => relay.kill());
        relay.once('error', () => this.#closed(tunnelId));
        relay.once('close', () => this.#closed(tunnelId));

        return { tunnelId };
    }

    write({ tunnelId, bytes }: TunnelData){
        this.#open.get(tunnelId)?.stdin.write(bytes);
    }

    end({ tunnelId }: TunnelTarget){
        this.#open.get(tunnelId)?.stdin.end();
    }

    closeAll(){
        for(const relay of this.#open.values()) relay.kill();
    }

    #closed(tunnelId: string){
        if(!this.#open.delete(tunnelId)) return;
        this.#push('tunnel.close', { tunnelId });
    }
}
