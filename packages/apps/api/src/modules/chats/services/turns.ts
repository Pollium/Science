import ChatTurn from '@/modules/chats/models/ChatTurn';
import { FindOptionsOrder } from 'typeorm';

const BY_POSITION: FindOptionsOrder<ChatTurn> = { position: 'ASC' };

export const turnsOf = (chatId: string): Promise<ChatTurn[]> => ChatTurn.find({ where: { chatId }, order: BY_POSITION });

export const isAnswering = (turn: ChatTurn): boolean => turn.state === 'working' || turn.state === 'writing';
