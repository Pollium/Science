import { toggleSidebar, useSidebarCollapsed } from '@/app/navigation/sidebar';
import { PanelLeft } from 'lucide-react';

const SidebarToggle = () => {
    const isCollapsed = useSidebarCollapsed();

    return (
        <button
            type='button'
            aria-label={isCollapsed ? 'Show the sidebar' : 'Hide the sidebar'}
            aria-expanded={!isCollapsed}
            title={isCollapsed ? 'Show the sidebar' : 'Hide the sidebar'}
            onClick={toggleSidebar}
            className='me-1 hidden size-7 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-hover hover:text-foreground lg:grid'
        >
            <PanelLeft className='size-4' aria-hidden='true' />
        </button>
    );
};

export default SidebarToggle;
