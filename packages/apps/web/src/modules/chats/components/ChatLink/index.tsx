import RenameField from '@/modules/chats/components/RenameField';
import { removeChat, renameChat } from '@/modules/chats/utils/store';
import ConfirmDialog from '@/shared/components/ConfirmDialog';
import { Dropdown } from '@heroui/react';
import { Chat } from '@science/contracts/chats/domain';
import { EllipsisVertical } from 'lucide-react';
import { useState } from 'react';
import { NavLink, useMatch, useNavigate } from 'react-router-dom';

const ChatLink = ({ chat }: { chat: Chat }) => {
    const navigate = useNavigate();
    const to = `/chats/${chat.id}`;
    const isCurrent = useMatch(to) !== null;
    const [isRenaming, setRenaming] = useState(false);
    const [isDeleting, setDeleting] = useState(false);

    const act = (key: string | number) => {
        if(key === 'rename') setRenaming(true);
        if(key === 'delete') setDeleting(true);
    };

    const remove = () => {
        setDeleting(false);
        removeChat(chat.id);
        if(isCurrent) void navigate('/chats');
    };

    return (
        <div className={`group flex h-7 items-center rounded-md transition-colors ${isCurrent ? 'bg-pressed' : 'hover:bg-hover'}`}>
            {isRenaming ? (
                <RenameField
                    value={chat.title}
                    onCommit={(title) => {
                        renameChat(chat.id, title);
                        setRenaming(false);
                    }}
                    onCancel={() => setRenaming(false)}
                />
            ) : (
                <>
                    <NavLink to={to} onDoubleClick={() => setRenaming(true)} className={`flex h-full min-w-0 flex-1 items-center px-2 text-[13px] ${isCurrent ? 'font-medium text-foreground' : 'text-foreground/80'}`}>
                        <span className='truncate'>{chat.title}</span>
                    </NavLink>
                    <span className='reveal shrink-0 pe-0.5' data-revealed={isCurrent ? 'true' : 'false'}>
                        <Dropdown>
                            <Dropdown.Trigger aria-label={`Actions for ${chat.title}`} className='grid size-6 place-items-center rounded-md text-muted outline-none transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:ring-2 focus-visible:ring-foreground/30 motion-reduce:transition-none'>
                                <EllipsisVertical className='size-4' aria-hidden='true' />
                            </Dropdown.Trigger>
                            <Dropdown.Popover placement='bottom end' className='min-w-[10rem] rounded-xl border border-line bg-raised'>
                                <Dropdown.Menu aria-label={`Actions for ${chat.title}`} onAction={act} className='p-1'>
                                    <Dropdown.Item id='rename' textValue='Rename' className='rounded-lg text-[13px]'>Rename</Dropdown.Item>
                                    <Dropdown.Item id='delete' textValue='Delete' variant='danger' className='rounded-lg text-[13px]'>Delete</Dropdown.Item>
                                </Dropdown.Menu>
                            </Dropdown.Popover>
                        </Dropdown>
                    </span>
                </>
            )}
            <ConfirmDialog
                isOpen={isDeleting}
                title={`Delete ${chat.title}?`}
                description='This deletes the whole conversation. A pipeline it started keeps running.'
                confirmLabel='Delete chat'
                onCancel={() => setDeleting(false)}
                onConfirm={remove}
            />
        </div>
    );
};

export default ChatLink;
