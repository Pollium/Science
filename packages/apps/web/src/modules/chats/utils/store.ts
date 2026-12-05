import { getData } from '@pollium/readable-react/query/data';
import { ChatSummary } from '@science/contracts/chats/domain';
import { chatRoutes } from '@science/contracts/chats/routes';

export const chatOf = (id: string): ChatSummary | undefined => getData(chatRoutes.list)?.find((chat) => chat.id === id) ?? getData(chatRoutes.read, { path: { id } });
