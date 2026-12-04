import SidebarEntry from '@/app/components/SidebarEntry';
import SidebarPanel from '@/app/components/SidebarPanel';
import { mainPlaces, resourcePlaces, settingsPlace } from '@/app/navigation/places';
import { pipelines } from '@/mock/pipelines';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { NavLink } from 'react-router-dom';

const AppPanel = ({ isActive }: { isActive: boolean }) => {
    const [isResearchOpen, setResearchOpen] = useState(true);
    const open = pipelines.filter((pipeline) => pipeline.status !== 'done');

    return (
        <SidebarPanel name='app' label='Science' isActive={isActive}>
            <div className='flex flex-col gap-px'>
                {mainPlaces.map((place) => <SidebarEntry key={place.to} place={place} />)}
            </div>

            <div className='flex flex-col gap-px'>
                <button type='button' aria-expanded={isResearchOpen} onClick={() => setResearchOpen(!isResearchOpen)} className='flex h-7 items-center gap-1 rounded-md px-2 text-[12px] font-medium text-muted hover:bg-hover'>
                    Research
                    <ChevronDown className={`size-3 transition-transform ${isResearchOpen ? '' : '-rotate-90'}`} aria-hidden='true' />
                </button>
                {isResearchOpen ? open.map((pipeline) => (
                    <NavLink key={pipeline.id} to={`/pipelines/${pipeline.id}`} className='flex h-7 items-center gap-2 rounded-md px-2 text-[13px] text-foreground/80 transition-colors hover:bg-hover'>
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

            <div className='mt-auto flex flex-col gap-px'>
                <SidebarEntry place={settingsPlace} />
            </div>
        </SidebarPanel>
    );
};

export default AppPanel;
