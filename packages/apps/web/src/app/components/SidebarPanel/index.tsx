import { ReactNode } from 'react';

interface SidebarPanelProps{
    name: string;
    label: string;
    isActive: boolean;
    children: ReactNode;
}

const SidebarPanel = ({ name, label, isActive, children }: SidebarPanelProps) => (
    <nav
        inert={!isActive}
        aria-label={label}
        data-state={isActive ? 'active' : 'idle'}
        className={`sidebar-panel sidebar-panel--${name} flex min-h-0 flex-col gap-4 overflow-y-auto overflow-x-hidden`}
    >
        {children}
    </nav>
);

export default SidebarPanel;
