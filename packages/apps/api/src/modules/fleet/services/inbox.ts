import AgentNote from '@/modules/fleet/models/AgentNote';
import { wake } from '@/modules/fleet/services/schedule';
import { In } from 'typeorm';

export const deliver = async (agentId: string, text: string) => {
    await AgentNote.create({ agentId, text, isRead: false }).save();
    await wake(agentId);
};

export const unreadOf = (agentId: string): Promise<AgentNote[]> => AgentNote.find({ where: { agentId, isRead: false }, order: { createdAt: 'ASC', id: 'ASC' } });

export const markRead = async (notes: AgentNote[]) => {
    if(notes.length === 0) return;
    await AgentNote.update({ id: In(notes.map((note) => note.id)) }, { isRead: true });
};

export const hasUnread = (agentId: string): Promise<boolean> => AgentNote.existsBy({ agentId, isRead: false });
