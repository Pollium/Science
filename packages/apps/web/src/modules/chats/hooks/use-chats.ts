import { snapshot, subscribe } from '@/modules/chats/utils/store';
import { Chat } from '@science/contracts/chats/domain';
import { useSyncExternalStore } from 'react';

export const useChats = (): Chat[] => useSyncExternalStore(subscribe, snapshot);

export const useChat = (id: string): Chat | undefined => useChats().find((chat) => chat.id === id);
