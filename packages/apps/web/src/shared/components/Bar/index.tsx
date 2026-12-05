import SidebarToggle from '@/app/components/SidebarToggle';
import ThemeMenu from '@/app/components/ThemeMenu';
import UserMenu from '@/app/components/UserMenu';
import { ReactNode } from 'react';

interface BarProps{
    children?: ReactNode;
    center?: ReactNode;
    actions?: ReactNode;
}

const Bar = ({ children = null, center = null, actions = null }: BarProps) => (
    <header className={`flex h-12 shrink-0 items-center gap-2 px-3 sm:px-4 ${center === null ? '' : 'lg:grid lg:grid-cols-[minmax(max-content,1fr)_auto_minmax(max-content,1fr)]'}`}>
        <div className='flex min-w-0 items-center gap-2'>
            <SidebarToggle />
            {children}
        </div>
        {center === null ? null : <div className='flex min-w-0 flex-1 justify-center lg:flex-none'>{center}</div>}
        <div className='ms-auto flex shrink-0 items-center justify-end gap-1'>
            {actions}
            {actions === null ? null : <span className='mx-1 h-4 w-px bg-line' aria-hidden='true' />}
            <ThemeMenu />
            <UserMenu />
        </div>
    </header>
);

export default Bar;
