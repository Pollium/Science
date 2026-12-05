import SidebarPanel from '@/app/components/SidebarPanel';
import { ArrowLeft, SquarePen } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import { useChats } from '@/modules/chats/hooks/use-chats';

const ROW = 'flex h-7 items-center gap-2 rounded-md px-2 text-[13px] transition-colors';

const ChatsPanel = ({ isActive }: { isActive: boolean }) => {
    const chats = useChats();

    return (
        <SidebarPanel name='chats' label='Chats' isActive={isActive}>
            <div className='flex flex-col gap-px'>
                <Link to='/' className={`${ROW} text-muted hover:bg-hover hover:text-foreground`}>
                    <ArrowLeft className='size-4 shrink-0' aria-hidden='true' />
                    Back to home
                </Link>
                <NavLink to='/chats' end className={({ isActive: isCurrent }) => `${ROW} ${isCurrent ? 'bg-pressed font-medium text-foreground' : 'text-foreground/80 hover:bg-hover'}`}>
                    <SquarePen className='size-4 shrink-0 text-muted' aria-hidden='true' />
                    New chat
                </NavLink>
            </div>
            <div className='flex min-h-0 flex-col gap-px'>
                <span className='flex h-7 items-center px-2 text-[12px] font-medium text-muted'>Recent</span>
                {chats.length === 0 ? <p className='px-2 text-[12.5px] leading-snug text-muted'>Your chats will show up here.</p> : chats.map((chat) => (
                    <NavLink key={chat.id} to={`/chats/${chat.id}`} className={({ isActive: isCurrent }) => `${ROW} ${isCurrent ? 'bg-pressed font-medium text-foreground' : 'text-foreground/80 hover:bg-hover'}`}>
                        <span className='truncate'>{chat.title}</span>
                    </NavLink>
                ))}
            </div>
        </SidebarPanel>
    );
};

export default ChatsPanel;
