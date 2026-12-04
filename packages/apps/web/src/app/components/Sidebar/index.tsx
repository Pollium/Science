import DemoNotice from '@/app/components/DemoNotice';
import SidebarEntry from '@/app/components/SidebarEntry';
import ThemeMenu from '@/app/components/ThemeMenu';
import { mainPlaces, resourcePlaces, settingsPlace } from '@/app/navigation/places';
import { pipelines } from '@/mock/pipelines';
import { session } from '@pollium/readable-react/session/session';
import { ChevronDown, LogOut, Search, SquarePen } from 'lucide-react';
import { useState } from 'react';
import { NavLink } from 'react-router-dom';

interface SidebarProps{
    onSearch: () => void;
}

const Sidebar = ({ onSearch }: SidebarProps) => {
    const [isResearchOpen, setResearchOpen] = useState(true);
    const open = pipelines.filter((pipeline) => pipeline.status !== 'done');

    return (
        <aside className='hidden w-[236px] shrink-0 flex-col gap-4 px-2 pb-2 pt-2 lg:flex'>
            <div className='flex items-center gap-1'>
                <span className='flex h-8 min-w-0 flex-1 items-center gap-2 px-1.5'>
                    <img src='/favicon.svg' alt='' className='size-5 shrink-0 rounded-[5px]' />
                    <span className='truncate text-[13px] font-medium'>Pollium</span>
                    <span className='text-[12px] text-faint'>Science</span>
                </span>
                <button type='button' aria-label='Search' title='⌘K' onClick={onSearch} className='grid size-7 place-items-center rounded-md text-muted transition-colors hover:bg-hover hover:text-foreground'>
                    <Search className='size-[15px]' aria-hidden='true' />
                </button>
                <NavLink to='/pipelines/new' aria-label='New pipeline' title='New pipeline (N)' className='grid size-7 place-items-center rounded-md border border-line bg-panel text-foreground shadow-[0_1px_1px_rgba(0,0,0,0.04)] transition-colors hover:bg-band'>
                    <SquarePen className='size-[14px]' aria-hidden='true' />
                </NavLink>
            </div>

            <nav aria-label='Science' className='flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto'>
                <div className='flex flex-col gap-px'>
                    {mainPlaces.map((place) => <SidebarEntry key={place.to} place={place} />)}
                </div>

                <div className='flex flex-col gap-px'>
                    <button type='button' aria-expanded={isResearchOpen} onClick={() => setResearchOpen(!isResearchOpen)} className='flex h-7 items-center gap-1 rounded-md px-2 text-[12px] font-medium text-muted hover:bg-hover'>
                        Research
                        <ChevronDown className={`size-3 transition-transform ${isResearchOpen ? '' : '-rotate-90'}`} aria-hidden='true' />
                    </button>
                    {isResearchOpen ? open.map((pipeline) => (
                        <NavLink key={pipeline.id} to={`/pipelines/${pipeline.id}`} className={({ isActive }) => `flex h-7 items-center gap-2 rounded-md px-2 text-[13px] transition-colors ${isActive ? 'bg-pressed font-medium text-foreground' : 'text-foreground/80 hover:bg-hover'}`}>
                            <span className='grid size-4 shrink-0 place-items-center' aria-hidden='true'>
                                <span className='size-2 rounded-[3px]' style={{ backgroundColor: pipeline.color }} />
                            </span>
                            <span className='truncate'>{pipeline.title}</span>
                        </NavLink>
                    )) : null}
                </div>

                <div className='flex flex-col gap-px'>
                    <span className='flex h-7 items-center px-2 text-[12px] font-medium text-muted'>{resourcePlaces.title}</span>
                    {resourcePlaces.places.map((place) => <SidebarEntry key={place.to} place={place} />)}
                </div>

                <div className='mt-auto flex flex-col gap-2'>
                    <DemoNotice />
                    <SidebarEntry place={settingsPlace} />
                </div>
            </nav>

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
