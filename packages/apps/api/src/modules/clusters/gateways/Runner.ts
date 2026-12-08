import PresenceService from '@/modules/clusters/services/presence';
import { runnerExecs } from '@/modules/clusters/services/runner-execs';
import { RunnerCredentialRoute } from '@/modules/clusters/services/runner-guard';
import { runnerHub } from '@/modules/clusters/services/runner-hub';
import { runnerTunnels } from '@/modules/clusters/services/runner-tunnels';
import { reattachCommands } from '@/modules/terminals/services/run-command';
import { CurrentUser } from '@pollium/readable/auth/params';
import { eventBus } from '@pollium/readable/events/EventBus';
import BaseGateway, { Bytes, Channel, Connection, OnConnect, OnDisconnect, OnMessage, Payload } from '@pollium/readable/gateway/Gateway';
import { Middleware } from '@pollium/readable/http/middleware';
import { ExecExit, ExecOutput, RUNNER_PROTOCOL, RunnerHeartbeat, RunnerHello, RunningExecs, TunnelData, TunnelTarget } from '@science/contracts/runner/domain';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { runnerGateway } from '@science/contracts/runner/routes';
import { fromWire } from '@science/contracts/runner/wire';
import typia from 'typia';

const MAX_FRAME_BYTES = 64 * 1024 * 1024;
const PING_MS = 20_000;

const isHello = typia.createIs<RunnerHello>();
const isHeartbeat = typia.createIs<RunnerHeartbeat>();
const isExecOutput = typia.createIs<ExecOutput>();
const isExecExit = typia.createIs<ExecExit>();
const isRunningExecs = typia.createIs<RunningExecs>();
const isTunnelData = typia.createIs<TunnelData>();
const isTunnelTarget = typia.createIs<TunnelTarget>();

@Channel(runnerGateway.channel, { maxPayload: MAX_FRAME_BYTES, pingIntervalMs: PING_MS, compression: false, refusal: 'close' })
@Middleware(RunnerCredentialRoute)
export default class RunnerGateway extends BaseGateway{
    #presence = new PresenceService();

    @OnConnect()
    async connected(@CurrentUser() credentialHash: string, @Connection() connection: Connection){
        const clusterIds = await this.#presence.attach(credentialHash);
        runnerHub.attach(clusterIds, connection);
        for(const clusterId of clusterIds) eventBus.emit('cluster.connected', { clusterId });
    }

    @OnDisconnect()
    async disconnected(@Connection() connection: Connection){
        runnerExecs.dropped(connection);
        runnerTunnels.dropped(connection);
        await this.#presence.detach(runnerHub.detach(connection));
    }

    @OnMessage('runner.hello')
    async hello(@CurrentUser() credentialHash: string, @Payload() frame: unknown){
        if(!isHello(frame)) throw RunnerErrors.MalformedRequest('runner.hello');
        if(frame.protocol !== RUNNER_PROTOCOL) throw RunnerErrors.UnsupportedProtocol(String(frame.protocol));
        await this.#presence.describe(credentialHash, frame.facts);
    }

    @OnMessage('runner.heartbeat')
    async heartbeat(@CurrentUser() credentialHash: string, @Payload() frame: unknown){
        if(!isHeartbeat(frame)) throw RunnerErrors.MalformedRequest('runner.heartbeat');
        await this.#presence.beat(credentialHash, frame);
    }

    @OnMessage('exec.output')
    output(@Payload() frame: unknown, @Bytes() bytes: Uint8Array | undefined, @Connection() connection: Connection){
        const output = fromWire(frame, bytes);
        if(!isExecOutput(output)) throw RunnerErrors.MalformedRequest('exec.output');
        runnerExecs.output(connection, output);
    }

    @OnMessage('exec.exit')
    exit(@Payload() frame: unknown, @Connection() connection: Connection){
        if(!isExecExit(frame)) throw RunnerErrors.MalformedRequest('exec.exit');
        runnerExecs.exited(connection, frame);
    }

    @OnMessage('exec.running')
    async running(@Payload() frame: unknown, @Connection() connection: Connection){
        if(!isRunningExecs(frame)) throw RunnerErrors.MalformedRequest('exec.running');
        await reattachCommands(connection, runnerHub.clustersOf(connection), frame);
    }

    @OnMessage('tunnel.data')
    tunnelData(@Payload() frame: unknown, @Bytes() bytes: Uint8Array | undefined, @Connection() connection: Connection){
        const data = fromWire(frame, bytes);
        if(!isTunnelData(data)) throw RunnerErrors.MalformedRequest('tunnel.data');
        runnerTunnels.received(connection, data);
    }

    @OnMessage('tunnel.close')
    tunnelClose(@Payload() frame: unknown, @Connection() connection: Connection){
        if(!isTunnelTarget(frame)) throw RunnerErrors.MalformedRequest('tunnel.close');
        runnerTunnels.closed(connection, frame);
    }
}
