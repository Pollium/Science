import { toastFailure } from '@/modules/chats/utils/copy';
import ConfirmDialog from '@/shared/components/ConfirmDialog';
import RenameField from '@/shared/components/RenameField';
import { Dropdown } from '@heroui/react';
import { removeData, updateData } from '@pollium/readable-react/query/data';
import { useMutation } from '@pollium/readable-react/query/useMutation';
import { ChatSummary } from '@science/contracts/chats/domain';
import { chatRoutes } from '@science/contracts/chats/routes';
import { EllipsisVertical } from 'lucide-react';
import { useState } from 'react';
import { NavLink, useMatch, useNavigate } from 'react-router-dom';

const ChatLink = ({ chat }: { chat: ChatSummary }) => {
    const navigate = useNavigate();
    const to = `/chats/${chat.id}`;
    const isCurrent = useMatch(to) !== null;
    const [isRenaming, setRenaming] = useState(false);
    const [isDeleting, setDeleting] = useState(false);
    const path = { id: chat.id };
    const renameChat = useMutation(chatRoutes.rename, {
        path,
        optimistic: ({ title }) => updateData(chatRoutes.list, (chats) => chats.map((each) => each.id === chat.id ? { ...each, title } : each))
    });
    const removeChat = useMutation(chatRoutes.remove, {
        path,
        optimistic: () => updateData(chatRoutes.list, (chats) => chats.filter((each) => each.id !== chat.id))
    });

    const act = (key: string | number) => {
        if(key === 'rename') setRenaming(true);
        if(key === 'delete') setDeleting(true);
    };

    const rename = async (title: string) => {
        setRenaming(false);
        try{
            await renameChat.run({ body: { title } });
        }catch(cause){
            toastFailure(cause);
        }
    };

    const remove = async () => {
        setDeleting(false);
        if(isCurrent) void navigate('/chats');
        try{
            await removeChat.run();
            removeData(chatRoutes.read, { path });
        }catch(cause){
            toastFailure(cause);
        }
    };

    return (
        <div className={`group flex h-7 items-center rounded-md transition-colors ${isCurrent ? 'bg-pressed' : 'hover:bg-hover'}`}>
            {isRenaming ? (
                <RenameField
                    value={chat.title}
                    label='Chat name'
                    className='h-full min-w-0 flex-1 px-2 text-[13px]'
                    onCommit={(title) => void rename(title)}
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
                onConfirm={() => void remove()}
            />
        </div>
    );
};

export default ChatLink;
