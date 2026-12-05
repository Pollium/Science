import { runnerHub } from '@/modules/clusters/services/runner-hub';
import { Connection } from '@pollium/readable/gateway/Connection';
import { TunnelData, TunnelTarget } from '@science/contracts/runner/domain';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { randomUUID } from 'node:crypto';
import { Duplex } from 'node:stream';

type Done = (error?: Error | null) => void;

interface Open{
    connection: Connection;
    tunnel: Tunnel;
}

const HIGH_WATER_BYTES = 4 * 1024 * 1024;

class Tunnel extends Duplex{
    #connection: Connection;
    #tunnelId: string;
    #isClosed = false;

    constructor(connection: Connection, tunnelId: string){
        super();
        this.#connection = connection;
        this.#tunnelId = tunnelId;
    }

    received(bytes: Uint8Array){
        this.push(bytes);
    }

    ended(){
        this.#isClosed = true;
        this.push(null);
    }

    override _read(){}

    override _write(chunk: Buffer, _encoding: BufferEncoding, done: Done){
        if(!this.#connection.send('tunnel.data', { tunnelId: this.#tunnelId }, chunk)) return done(RunnerErrors.Offline());
        void this.#drained(done);
    }

    override _final(done: Done){
        this.#close();
        done();
    }

    override _destroy(error: Error | null, done: Done){
        this.#close();
        done(error);
    }

    async #drained(done: Done){
        if(this.#connection.bufferedAmount > HIGH_WATER_BYTES) await this.#connection.drained();
        done();
    }

    #close(){
        if(this.#isClosed) return;
        this.#isClosed = true;
        this.#connection.send('tunnel.close', { tunnelId: this.#tunnelId });
    }
}

export class RunnerTunnels{
    #open = new Map<string, Open>();

    async open(clusterId: string, workspaceId: string): Promise<Duplex>{
        const connection = runnerHub.linkOf(clusterId);
        const tunnelId = randomUUID();
        const tunnel = new Tunnel(connection, tunnelId);
        this.#open.set(tunnelId, { connection, tunnel });
        tunnel.once('close', () => this.#open.delete(tunnelId));
        try{
            await runnerHub.call(clusterId, { type: 'tunnel.open', workspaceId, tunnelId });
        }catch(error: unknown){
            tunnel.destroy();
            throw error;
        }

        return tunnel;
    }

    received(connection: Connection, { tunnelId, bytes }: TunnelData){
        this.#of(connection, tunnelId)?.received(bytes);
    }

    closed(connection: Connection, { tunnelId }: TunnelTarget){
        this.#of(connection, tunnelId)?.ended();
    }

    dropped(connection: Connection){
        for(const open of this.#open.values()){
            if(open.connection === connection) open.tunnel.destroy(RunnerErrors.Offline());
        }
    }

    #of(connection: Connection, tunnelId: string): Tunnel | undefined{
        const open = this.#open.get(tunnelId);

        return open?.connection === connection ? open.tunnel : undefined;
    }
}

export const runnerTunnels = new RunnerTunnels();
