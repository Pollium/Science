import { Place } from '@/app/navigation/places';
import { NavLink } from 'react-router-dom';

const SidebarEntry = ({ place }: { place: Place }) => {
    const Icon = place.icon;

    return (
        <NavLink
            to={place.to}
            end={place.to === '/'}
            className={({ isActive }) => `group flex h-7 items-center gap-2 rounded-md px-2 text-[13px] transition-colors ${isActive ? 'bg-pressed font-medium text-foreground' : 'text-foreground/80 hover:bg-hover'}`}
        >
            <Icon className='size-4 shrink-0 text-muted group-aria-[current=page]:text-foreground' aria-hidden='true' />
            <span className='truncate'>{place.label}</span>
            {place.count === 0 ? null : <span className='ms-auto text-[12px] text-faint'>{place.count}</span>}
        </NavLink>
    );
};

export default SidebarEntry;
