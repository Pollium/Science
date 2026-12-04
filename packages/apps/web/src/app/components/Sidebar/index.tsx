import AppPanel from '@/app/components/AppPanel';
import PipelinePanel from '@/app/components/PipelinePanel';
import ThemeMenu from '@/app/components/ThemeMenu';
import { pipelineById } from '@/mock/pipelines';
import { session } from '@pollium/readable-react/session/session';
import { LogOut, Search, SquarePen } from 'lucide-react';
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
    const [lastId, setLastId] = useState(insideId);
    if(insideId !== null && insideId !== lastId) setLastId(insideId);

    return (
        <aside className='hidden w-[236px] shrink-0 flex-col gap-4 px-2 pb-2 pt-2 lg:flex'>
            <div className='flex items-center gap-1'>
                <span className='flex h-8 min-w-0 flex-1 items-center gap-1.5 px-2'>
                    <span className='truncate text-[13px] font-semibold'>Pollium</span>
                    <span className='text-[12px] text-faint'>Science</span>
                </span>
                <button type='button' aria-label='Search' title='⌘K' onClick={onSearch} className='grid size-7 place-items-center rounded-md text-muted transition-colors hover:bg-hover hover:text-foreground'>
                    <Search className='size-[15px]' aria-hidden='true' />
                </button>
                <NavLink to='/pipelines/new' aria-label='New pipeline' title='New pipeline (N)' className='grid size-7 place-items-center rounded-md border border-line bg-panel text-foreground shadow-[0_1px_1px_rgba(0,0,0,0.04)] transition-colors hover:bg-band'>
                    <SquarePen className='size-[14px]' aria-hidden='true' />
                </NavLink>
            </div>

            <div className='grid min-h-0 flex-1'>
                <AppPanel isActive={insideId === null} />
                {lastId === null ? null : <PipelinePanel pipelineId={lastId} isActive={insideId !== null} />}
            </div>

            <div className='flex items-center gap-2 px-1.5'>
                <span className='grid size-5 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#56B4E9] to-[#009E73] text-[9px] font-semibold text-white' aria-hidden='true'>R</span>
                <span className='min-w-0 flex-1 truncate text-[12.5px] text-muted'>Research lab</span>
                <ThemeMenu />
                <button type='button' aria-label='Sign out' title='Sign out' onClick={() => session.end()} className='grid size-7 place-items-center rounded-md text-muted transition-colors hover:bg-hover hover:text-foreground'>
                    <LogOut className='size-[15px]' aria-hidden='true' />
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
