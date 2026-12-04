import SidebarEntry from '@/app/components/SidebarEntry';
import SidebarPanel from '@/app/components/SidebarPanel';
import { mainPlaces, resourcePlaces, settingsPlace } from '@/app/navigation/places';
import { pipelines } from '@/mock/pipelines';
import { useIdeas } from '@/modules/ideas/hooks/use-ideas';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { NavLink } from 'react-router-dom';

const RECENT_IDEAS = 5;

const AppPanel = ({ isActive }: { isActive: boolean }) => {
    const [isResearchOpen, setResearchOpen] = useState(true);
    const [isIdeasOpen, setIdeasOpen] = useState(true);
    const open = pipelines.filter((pipeline) => pipeline.status !== 'done');
    const ideas = useIdeas().slice(0, RECENT_IDEAS);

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
                    <NavLink key={pipeline.id} to={`/pipelines/${pipeline.id}`} className='flex h-7 items-center rounded-md pe-2 ps-8 text-[13px] text-foreground/80 transition-colors hover:bg-hover'>
                        <span className='truncate'>{pipeline.title}</span>
                    </NavLink>
                )) : null}
            </div>

            {ideas.length === 0 ? null : (
                <div className='flex flex-col gap-px'>
                    <button type='button' aria-expanded={isIdeasOpen} onClick={() => setIdeasOpen(!isIdeasOpen)} className='flex h-7 items-center gap-1 rounded-md px-2 text-[12px] font-medium text-muted hover:bg-hover'>
                        Ideas
                        <ChevronDown className={`size-3 transition-transform ${isIdeasOpen ? '' : '-rotate-90'}`} aria-hidden='true' />
                    </button>
                    {isIdeasOpen ? ideas.map((idea) => (
                        <NavLink key={idea.id} to={`/ideas/${idea.id}`} className={({ isActive: isCurrent }) => `flex h-7 items-center rounded-md pe-2 ps-8 text-[13px] transition-colors ${isCurrent ? 'bg-pressed font-medium text-foreground' : 'text-foreground/80 hover:bg-hover'}`}>
                            <span className='truncate'>{idea.title}</span>
                        </NavLink>
                    )) : null}
                </div>
            )}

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
