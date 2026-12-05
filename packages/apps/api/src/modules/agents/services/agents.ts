import AgentModel from '@/modules/agents/models/Agent';
import AgentMessageModel from '@/modules/agents/models/AgentMessage';
import { toPipeline } from '@/modules/pipelines/services/live';
import { ownedPipeline } from '@/modules/pipelines/services/owned';
import { findOrThrow } from '@pollium/readable/database/queries';
import { eventBus } from '@pollium/readable/events/EventBus';
import { parseId } from '@pollium/readable/http/params';
import { Agent, AgentMessage, AgentRole, AgentStatus, MessageKind, RESEARCHER, SendMessageInput } from '@science/contracts/agents/domain';
import { AgentErrors } from '@science/contracts/agents/errors';
import { In } from 'typeorm';

export interface NewAgent{
    role: AgentRole;
    name: string;
    model: string;
    status: AgentStatus;
    task: string;
    lane: number;
    row: number;
}

export interface AgentChange{
    status: AgentStatus;
    task: string;
}

export interface AgentPlace{
    lane: number;
    row: number;
}

export interface NewMessage{
    fromId: string;
    toId: string;
    kind: MessageKind;
    body: string;
}

export interface MessageSent{
    labId: string;
    pipelineId: string;
    messageId: string;
    toId: string;
}

declare global{
    interface EventMap{
        'message.sent': MessageSent;
    }
}

export const toAgent = (agent: AgentModel): Agent => ({
    id: agent.id,
    pipelineId: agent.pipelineId,
    role: agent.role,
    name: agent.name,
    model: agent.model,
    status: agent.status,
    task: agent.task,
    tokens: agent.tokens,
    lane: agent.lane,
    row: agent.row
});

export const toMessage = (message: AgentMessageModel): AgentMessage => ({
    id: message.id,
    pipelineId: message.pipelineId,
    fromId: message.fromId,
    toId: message.toId,
    kind: message.kind,
    body: message.body,
    at: message.at.toISOString()
});

export const agentOf = (pipelineId: string, agentId: string): Promise<AgentModel> => findOrThrow(AgentModel, { id: agentId, pipelineId }, AgentErrors.NotFound);

export default class AgentService{
    async listOf(labId: string, pipelineId: string): Promise<Agent[]>{
        await ownedPipeline(labId, pipelineId);
        const agents = await AgentModel.find({ where: { pipelineId }, order: { lane: 'ASC', row: 'ASC' } });

        return agents.map(toAgent);
    }

    async messagesOf(labId: string, pipelineId: string): Promise<AgentMessage[]>{
        await ownedPipeline(labId, pipelineId);
        const messages = await AgentMessageModel.find({ where: { pipelineId }, order: { at: 'ASC', id: 'ASC' } });

        return messages.map(toMessage);
    }

    async send(labId: string, pipelineId: string, input: SendMessageInput): Promise<AgentMessage>{
        await ownedPipeline(labId, pipelineId);
        const toId = parseId(input.toId);
        const message = await this.post(pipelineId, { fromId: RESEARCHER, toId, kind: 'note', body: input.body });
        eventBus.emit('message.sent', { labId, pipelineId, messageId: message.id, toId });

        return message;
    }

    async create(pipelineId: string, input: NewAgent): Promise<Agent>{
        const agent = toAgent(await AgentModel.create({ pipelineId, ...input }).save());
        toPipeline(pipelineId, 'agent.changed', agent);

        return agent;
    }

    async setStatus(agentId: string, change: AgentChange): Promise<Agent>{
        const model = await findOrThrow(AgentModel, { id: agentId }, AgentErrors.NotFound);

        return this.#changed(Object.assign(model, change));
    }

    async setPlace(agentId: string, place: AgentPlace): Promise<Agent>{
        const model = await findOrThrow(AgentModel, { id: agentId }, AgentErrors.NotFound);

        return this.#changed(Object.assign(model, place));
    }

    async addTokens(agentId: string, tokens: number): Promise<Agent>{
        const model = await findOrThrow(AgentModel, { id: agentId }, AgentErrors.NotFound);
        model.tokens += tokens;

        return this.#changed(model);
    }

    async post(pipelineId: string, input: NewMessage): Promise<AgentMessage>{
        const body = input.body.trim();
        if(body === '') throw AgentErrors.EmptyMessage();
        const ends = [input.fromId, input.toId].filter((id) => id !== RESEARCHER);
        const known = await AgentModel.countBy({ pipelineId, id: In(ends) });
        if(known !== new Set(ends).size) throw AgentErrors.NotFound();
        const message = toMessage(await AgentMessageModel.create({ pipelineId, ...input, body, at: new Date() }).save());
        toPipeline(pipelineId, 'message.posted', message);

        return message;
    }

    async #changed(model: AgentModel): Promise<Agent>{
        const agent = toAgent(await model.save());
        toPipeline(agent.pipelineId, 'agent.changed', agent);

        return agent;
    }
}
