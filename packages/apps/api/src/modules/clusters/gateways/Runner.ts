import PresenceService from '@/modules/clusters/services/presence';
import { RunnerCredentialRoute } from '@/modules/clusters/services/runner-guard';
import { runnerHub } from '@/modules/clusters/services/runner-hub';
import { CurrentUser } from '@pollium/readable/auth/params';
import BaseGateway, { Channel, Connection, OnConnect, OnDisconnect, OnMessage, Payload } from '@pollium/readable/gateway/Gateway';
import { Middleware } from '@pollium/readable/http/middleware';
import { RUNNER_PROTOCOL, RunnerHeartbeat, RunnerHello } from '@science/contracts/runner/domain';
import { RunnerErrors } from '@science/contracts/runner/errors';
import { runnerGateway } from '@science/contracts/runner/routes';
import typia from 'typia';

const MAX_FRAME_BYTES = 64 * 1024 * 1024;
const PING_MS = 20_000;

const isHello = typia.createIs<RunnerHello>();
const isHeartbeat = typia.createIs<RunnerHeartbeat>();

@Channel(runnerGateway.channel, { maxPayload: MAX_FRAME_BYTES, pingIntervalMs: PING_MS, compression: false, refusal: 'close' })
@Middleware(RunnerCredentialRoute)
export default class RunnerGateway extends BaseGateway{
    #presence = new PresenceService();

    @OnConnect()
    async connected(@CurrentUser() credentialHash: string, @Connection() connection: Connection){
        runnerHub.attach(await this.#presence.attach(credentialHash), connection);
    }

    @OnDisconnect()
    async disconnected(@Connection() connection: Connection){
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
        await this.#presence.beat(credentialHash, frame.load);
    }
}
