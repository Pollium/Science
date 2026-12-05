import { useQuery } from '@pollium/readable-react/query/useQuery';
import { Chat, ChatSummary } from '@science/contracts/chats/domain';
import { chatRoutes } from '@science/contracts/chats/routes';

const NO_CHATS: ChatSummary[] = [];

export const useChats = (): ChatSummary[] => useQuery(chatRoutes.list).data ?? NO_CHATS;

export const useChat = (id: string): Chat | undefined => useQuery(chatRoutes.read, id !== '' && { path: { id } }).data ?? undefined;
