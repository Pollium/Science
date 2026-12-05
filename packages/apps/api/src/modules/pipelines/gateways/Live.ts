import LabService from '@/modules/labs/services/labs';
import { labRoom, pipelineRoom } from '@/modules/pipelines/services/live';
import { ownedPipeline } from '@/modules/pipelines/services/owned';
import { SocketAuthenticatedRoute } from '@pollium/readable/auth/guards';
import { CurrentUser } from '@pollium/readable/auth/params';
import { eventBus } from '@pollium/readable/events/EventBus';
import BaseGateway, { Channel, Connection, OnConnect, OnMessage, Payload } from '@pollium/readable/gateway/Gateway';
import { Middleware } from '@pollium/readable/http/middleware';
import { parseId } from '@pollium/readable/http/params';
import { LabErrors } from '@science/contracts/labs/errors';
import { PipelineWatch, liveGateway } from '@science/contracts/pipelines/live';

interface LiveData{
    labId?: string;
}

const labOf = (connection: Connection<LiveData>): string => {
    const { labId } = connection.data;
    if(labId === undefined) throw LabErrors.NoLab();

    return labId;
};

@Channel(liveGateway.channel)
@Middleware(SocketAuthenticatedRoute)
export default class LiveGateway extends BaseGateway{
    #labs = new LabService();

    constructor(){
        super();
        eventBus.on('live.frame', ({ room, type, data }) => this.connections.sendToRoom(room, { type, data }));
    }

    @OnConnect()
    async connect(@CurrentUser() researcherId: string, @Connection() connection: Connection<LiveData>){
        const labId = await this.#labs.labOf(researcherId);
        connection.data.labId = labId;
        this.connections.join(connection, labRoom(labId));
    }

    @OnMessage('pipeline.watch')
    async watch(@Payload() frame: PipelineWatch, @Connection() connection: Connection<LiveData>){
        const labId = labOf(connection);
        const pipelineId = parseId(frame.pipelineId);
        const access = () => ownedPipeline(labId, pipelineId);
        await access();
        this.connections.join(connection, pipelineRoom(pipelineId), access);
    }

    @OnMessage('pipeline.leave')
    leave(@Payload() frame: PipelineWatch, @Connection() connection: Connection<LiveData>){
        this.connections.leave(connection, pipelineRoom(parseId(frame.pipelineId)));
    }
}
