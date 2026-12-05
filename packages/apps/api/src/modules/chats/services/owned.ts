import { ChatOwner } from '@/modules/chats/contracts/owner';
import Chat from '@/modules/chats/models/Chat';
import { findOrThrow } from '@pollium/readable/database/queries';
import { ChatErrors } from '@science/contracts/chats/errors';

export const ownedChat = (owner: ChatOwner, id: string): Promise<Chat> => findOrThrow(Chat, { id, labId: owner.labId, researcherId: owner.researcherId }, ChatErrors.NotFound);
