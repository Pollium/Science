import CommandMenu from '@/app/components/CommandMenu';
import Sidebar from '@/app/components/Sidebar';
import { everyPlace, mainPlaces, newPipelinePlace } from '@/app/navigation/places';
import { visit } from '@/app/navigation/recents';
import { useLabLive } from '@/app/navigation/use-lab-live';
import { useSidebarCollapsed } from '@/app/navigation/sidebar';
import { Toast } from '@heroui/react';
import { Plus, Search } from 'lucide-react';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';

const CHORD_MS = 1200;

const isTyping = (target: EventTarget | null): boolean =>
    target instanceof HTMLElement && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);

const ScienceLayout = () => {
    const navigate = useNavigate();
    const { pathname, search } = useLocation();
    const [isSearching, setSearching] = useState(false);
    const isCollapsed = useSidebarCollapsed();
    const chord = useRef(0);
    useLabLive();

    const onKey = useEffectEvent((event: KeyboardEvent) => {
        if((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k'){
            event.preventDefault();
            setSearching(!isSearching);

            return;
        }
        if(isSearching || isTyping(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;

        const key = event.key.toLowerCase();
        if(Date.now() - chord.current < CHORD_MS){
            chord.current = 0;
            const place = everyPlace.find((entry) => entry.keys[1].toLowerCase() === key);
            if(place !== undefined) void navigate(place.to);

            return;
        }
        if(key === 'g') chord.current = Date.now();
        if(key === 'n') void navigate(newPipelinePlace.to);
    });

    useEffect(() => {
        void visit(pathname, search);
    }, [pathname, search]);

    useEffect(() => {
        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, []);

    return (
        <div className='flex h-dvh overflow-hidden bg-side text-foreground'>
            <Sidebar onSearch={() => setSearching(true)} />

            <div className={`flex min-w-0 flex-1 flex-col transition-[padding] duration-300 ease-[var(--ease-emphasized)] motion-reduce:transition-none lg:py-2 lg:pe-2 ${isCollapsed ? 'lg:ps-2' : ''}`}>
                <main className='relative flex min-h-0 flex-1 flex-col overflow-hidden border-line bg-panel lg:rounded-lg lg:border'>
                    <Outlet />
                </main>
                <nav aria-label='Science' className='flex h-14 shrink-0 items-stretch border-t border-line bg-panel lg:hidden'>
                    {mainPlaces.map((place) => (
                        <NavLink key={place.to} to={place.to} end aria-label={place.label} className={({ isActive }) => `flex flex-1 items-center justify-center ${isActive ? 'text-foreground' : 'text-muted'}`}>
                            <place.icon className='size-5' aria-hidden='true' />
                        </NavLink>
                    ))}
                    <NavLink to={newPipelinePlace.to} aria-label={newPipelinePlace.label} className='flex flex-1 items-center justify-center text-muted'>
                        <Plus className='size-5' aria-hidden='true' />
                    </NavLink>
                    <button type='button' aria-label='Search' onClick={() => setSearching(true)} className='flex flex-1 items-center justify-center text-muted'>
                        <Search className='size-5' aria-hidden='true' />
                    </button>
                </nav>
            </div>

            <CommandMenu isOpen={isSearching} onClose={() => setSearching(false)} />
            <Toast.Provider placement='bottom' />
        </div>
    );
};

export default ScienceLayout;
