import AppPanel from '@/app/components/AppPanel';
import ChatsPanel from '@/app/components/ChatsPanel';
import PipelinePanel from '@/app/components/PipelinePanel';
import { pipelineById } from '@/mock/pipelines';
import { Search, SquarePen } from 'lucide-react';
import { useSidebarCollapsed } from '@/app/navigation/sidebar';
import { useState } from 'react';
import { NavLink, matchPath, useLocation } from 'react-router-dom';

interface SidebarProps{
    onSearch: () => void;
}

const PIPELINE_PATH = '/pipelines/:pipelineId';

const Sidebar = ({ onSearch }: SidebarProps) => {
    const { pathname } = useLocation();
    const openId = matchPath(PIPELINE_PATH, pathname)?.params.pipelineId;
    const insideId = openId !== undefined && pipelineById(openId) !== undefined ? openId : null;
    const isChats = pathname === '/chats' || pathname.startsWith('/chats/');
    const isCollapsed = useSidebarCollapsed();
    const [lastId, setLastId] = useState(insideId);
    if(insideId !== null && insideId !== lastId) setLastId(insideId);

    return (
        <aside inert={isCollapsed} data-state={isCollapsed ? 'idle' : 'active'} className='app-sidebar hidden shrink-0 overflow-hidden lg:flex'>
            <div className='flex w-[236px] shrink-0 flex-col gap-4 p-2'>
                <div className='flex items-center gap-1'>
                    <span className='flex h-8 min-w-0 flex-1 items-center gap-1.5 px-2'>
                        <span className='truncate text-[13px] font-semibold'>Pollium</span>
                        <span className='text-[12px] text-faint'>Science</span>
                    </span>
                    <button type='button' aria-label='Search' title='⌘K' onClick={onSearch} className='grid size-7 place-items-center rounded-md text-muted transition-colors hover:bg-hover hover:text-foreground'>
                        <Search className='size-[15px]' aria-hidden='true' />
                    </button>
                    <NavLink to='/chats' aria-label='New chat' title='New chat' className='grid size-7 place-items-center rounded-md border border-line bg-panel text-foreground shadow-[0_1px_1px_rgba(0,0,0,0.04)] transition-colors hover:bg-band'>
                        <SquarePen className='size-[14px]' aria-hidden='true' />
                    </NavLink>
                </div>

                <div className='grid min-h-0 flex-1'>
                    <AppPanel isActive={insideId === null && !isChats} />
                    {lastId === null ? null : <PipelinePanel pipelineId={lastId} isActive={insideId !== null} />}
                    <ChatsPanel isActive={isChats} />
                </div>
            </div>
        </aside>
    );
};

export default Sidebar;
