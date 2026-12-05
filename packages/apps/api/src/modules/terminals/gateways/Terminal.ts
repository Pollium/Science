import LabService from '@/modules/labs/services/labs';
import { TerminalEvent, roomOf, terminalTopic } from '@/modules/terminals/services/feed';
import { SocketAuthenticatedRoute } from '@pollium/readable/auth/guards';
import { CurrentUser } from '@pollium/readable/auth/params';
import { broadcast } from '@pollium/readable/events/Broadcast';
import BaseGateway, { Channel, Connection, OnMessage, Payload } from '@pollium/readable/gateway/Gateway';
import { Middleware } from '@pollium/readable/http/middleware';
import { PipelineWatch } from '@science/contracts/terminals/domain';
import { TerminalErrors } from '@science/contracts/terminals/errors';
import { terminalGateway } from '@science/contracts/terminals/routes';
import typia from 'typia';

const isWatch = typia.createIs<PipelineWatch>();

@Channel(terminalGateway.channel)
@Middleware(SocketAuthenticatedRoute)
export default class TerminalGateway extends BaseGateway{
    #labs = new LabService();

    constructor(){
        super();
        broadcast.subscribe<TerminalEvent>(terminalTopic(), ({ room, type, data }) => this.connections.sendToRoom(room, { type, data }));
    }

    @OnMessage('terminals.watch')
    async watch(@CurrentUser() researcherId: string, @Payload() frame: unknown, @Connection() connection: Connection){
        this.connections.join(connection, await this.#roomOf(researcherId, frame));
    }

    @OnMessage('terminals.leave')
    async leave(@CurrentUser() researcherId: string, @Payload() frame: unknown, @Connection() connection: Connection){
        this.connections.leave(connection, await this.#roomOf(researcherId, frame));
    }

    async #roomOf(researcherId: string, frame: unknown): Promise<string>{
        if(!isWatch(frame)) throw TerminalErrors.MalformedWatch();

        return roomOf(await this.#labs.labOf(researcherId), frame.pipelineId);
    }
}
