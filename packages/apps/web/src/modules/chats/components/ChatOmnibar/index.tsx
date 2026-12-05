import { useChats } from '@/modules/chats/hooks/use-chats';
import { AutocompleteFilter, Button, Input, ListBox, ListBoxItem, ListBoxItemIndicator, PopoverContent, PopoverDialog, PopoverRoot, Selection, TextField, useFilter } from '@heroui/react';
import { ChatSummary } from '@science/contracts/chats/domain';
import { ChevronDown, Search } from 'lucide-react';
import { useState } from 'react';
import { useMatch, useNavigate } from 'react-router-dom';

const ChatOmnibar = () => {
    const chats = useChats();
    const navigate = useNavigate();
    const currentId = useMatch('/chats/:chatId')?.params.chatId ?? null;
    const [isOpen, setOpen] = useState(false);
    const { contains } = useFilter({ sensitivity: 'base' });
    const current = chats.find((chat) => chat.id === currentId);

    const open = (keys: Selection) => {
        const [key] = keys === 'all' ? [] : [...keys];
        setOpen(false);
        if(key !== undefined && String(key) !== currentId) void navigate(`/chats/${String(key)}`);
    };

    return (
        <div className='w-full min-w-0 max-w-96 lg:w-96'>
            <PopoverRoot isOpen={isOpen} onOpenChange={setOpen}>
                <Button variant='ghost' size='sm' aria-haspopup='dialog' className='h-8 w-full min-w-0 gap-2 rounded-full border border-foreground/[0.08] px-3 text-[13px] font-medium text-foreground'>
                    <Search className='size-3.5 shrink-0 text-muted' aria-hidden='true' />
                    <span className='min-w-0 truncate'>{current?.title ?? 'Chats'}</span>
                    <ChevronDown className='ms-auto size-4 shrink-0 text-muted' aria-hidden='true' />
                </Button>
                <PopoverContent placement='bottom' className='w-96 max-w-[calc(100vw_-_2rem)] rounded-xl border border-line bg-raised'>
                    <PopoverDialog aria-label='Chats' className='p-1.5'>
                        <AutocompleteFilter filter={contains}>
                            <TextField aria-label='Find a chat' className='pb-1'>
                                <Input autoFocus placeholder='Find a chat…' className='border-0 bg-transparent px-2 text-[13.5px] shadow-none focus:border-0 focus:bg-transparent focus:ring-0' />
                            </TextField>
                            <ListBox
                                aria-label='Chats'
                                items={chats}
                                selectionMode='single'
                                disallowEmptySelection
                                selectedKeys={currentId === null ? [] : [currentId]}
                                onSelectionChange={open}
                                className='max-h-64 overflow-y-auto p-0'
                                renderEmptyState={() => <p className='px-2 py-3 text-center text-[13px] text-muted'>{chats.length === 0 ? 'Your chats will show up here' : 'No chat matches'}</p>}
                            >
                                {(chat: ChatSummary) => (
                                    <ListBoxItem id={chat.id} textValue={chat.title} className='rounded-full'>
                                        <span className='min-w-0 flex-1 truncate text-[13.5px] text-foreground'>{chat.title}</span>
                                        <ListBoxItemIndicator />
                                    </ListBoxItem>
                                )}
                            </ListBox>
                        </AutocompleteFilter>
                    </PopoverDialog>
                </PopoverContent>
            </PopoverRoot>
        </div>
    );
};

export default ChatOmnibar;
