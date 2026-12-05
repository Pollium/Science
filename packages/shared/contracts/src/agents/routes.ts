import { get, post } from '@pollium/readable-contracts/routing';
import { Agent, AgentMessage, SendMessageInput } from './domain';

export const agentRoutes = {
    list: get<Agent[]>('/pipelines/:id/agents'),
    messages: get<AgentMessage[]>('/pipelines/:id/messages'),
    send: post<SendMessageInput, AgentMessage>('/pipelines/:id/messages')
};
