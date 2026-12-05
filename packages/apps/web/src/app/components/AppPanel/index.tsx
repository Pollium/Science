import SidebarEntry from '@/app/components/SidebarEntry';
import SidebarPanel from '@/app/components/SidebarPanel';
import { resourcePlaces, settingsPlace } from '@/app/navigation/places';
import { useMainPlaces } from '@/app/navigation/use-main-places';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { NavLink } from 'react-router-dom';

const AppPanel = ({ isActive }: { isActive: boolean }) => {
    const [isResearchOpen, setResearchOpen] = useState(true);
    const places = useMainPlaces();
    const open = (useQuery(pipelineRoutes.list).data ?? []).filter((pipeline) => pipeline.status !== 'done');

    return (
        <SidebarPanel name='app' label='Science' isActive={isActive}>
            <div className='flex flex-col gap-px'>
                {places.map((place) => <SidebarEntry key={place.to} place={place} />)}
            </div>

            <div className='flex flex-col gap-px'>
                <button type='button' aria-expanded={isResearchOpen} onClick={() => setResearchOpen(!isResearchOpen)} className='flex h-7 items-center gap-1 rounded-md px-2 text-[12px] font-medium text-muted hover:bg-hover'>
                    Research
                    <ChevronDown className={`size-3 transition-transform ${isResearchOpen ? '' : '-rotate-90'}`} aria-hidden='true' />
                </button>
                {isResearchOpen ? open.map((pipeline) => (
                    <NavLink key={pipeline.id} to={`/pipelines/${pipeline.id}`} className='flex h-7 items-center rounded-md px-2 text-[13px] text-foreground/80 transition-colors hover:bg-hover'>
                        <span className='truncate'>{pipeline.title}</span>
                    </NavLink>
                )) : null}
            </div>

            <div className='flex flex-col gap-px'>
                <span className='flex h-7 items-center px-2 text-[12px] font-medium text-muted'>{resourcePlaces.title}</span>
                {resourcePlaces.places.map((place) => <SidebarEntry key={place.to} place={place} />)}
            </div>

            <div className='mt-auto flex flex-col gap-px'>
                <SidebarEntry place={settingsPlace} />
            </div>
        </SidebarPanel>
    );
};

export default AppPanel;
