import { useChannel } from '@pollium/readable-react/live/useChannel';
import { setData, updateData } from '@pollium/readable-react/query/data';
import { Chat, ChatTurn } from '@science/contracts/chats/domain';
import { TurnFrame, chatGateway, chatRoutes } from '@science/contracts/chats/routes';

const withTurn = (chat: Chat, turn: ChatTurn): Chat => chat.turns.some((each) => each.id === turn.id)
    ? { ...chat, turns: chat.turns.map((each) => each.id === turn.id ? turn : each) }
    : { ...chat, turns: [...chat.turns, turn] };

const showTurn = ({ chatId, turn }: TurnFrame) => {
    setData(chatRoutes.read, { path: { id: chatId } }, (chat) => chat === undefined ? undefined : withTurn(chat, turn));
};

const showChat = (chat: Chat) => {
    setData(chatRoutes.read, { path: { id: chat.id } }, chat);
    updateData(chatRoutes.list, (chats) => chats.some((each) => each.id === chat.id && each.title !== chat.title)
        ? chats.map((each) => each.id === chat.id ? { ...each, title: chat.title } : each)
        : undefined);
};

export const useLiveChat = (chatId: string) => {
    useChannel(chatGateway, { 'chat.turn': showTurn, 'chat.saved': showChat }, { join: ['chat.watch', { chatId }, 'chat.leave'] });
};
