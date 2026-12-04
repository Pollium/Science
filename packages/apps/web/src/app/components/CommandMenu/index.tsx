import Dialog from '@/shared/components/Dialog';
import Keys from '@/shared/components/Keys';
import { everyPlace } from '@/app/navigation/places';
import { pipelines } from '@/mock/pipelines';
import { FileUp, LucideIcon, Search, Server, Sparkles, Boxes } from 'lucide-react';
import { KeyboardEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';

interface CommandMenuProps{
    isOpen: boolean;
    onClose: () => void;
}

interface Command{
    id: string;
    group: string;
    label: string;
    detail: string;
    icon: LucideIcon | null;
    dot: string;
    keys: string[];
    to: string;
}

const ACTIONS: Command[] = [
    { id: 'frontier', group: 'Start', label: 'Research an open question', detail: 'Frontier research', icon: Sparkles, dot: '', keys: [], to: '/pipelines/new?kind=frontier' },
    { id: 'methods', group: 'Start', label: 'Write a methods paper', detail: 'A new method against published ones', icon: Boxes, dot: '', keys: [], to: '/pipelines/new?kind=methods' },
    { id: 'revision', group: 'Start', label: 'Import a paper to improve', detail: 'Folder or .zip with .tex', icon: FileUp, dot: '', keys: [], to: '/pipelines/new?kind=revision' },
    { id: 'connect', group: 'Start', label: 'Connect a machine', detail: 'Linux, macOS or Windows', icon: Server, dot: '', keys: [], to: '/clusters?connect=1' }
];

const CommandMenu = ({ isOpen, onClose }: CommandMenuProps) => {
    const navigate = useNavigate();
    const [text, setText] = useState('');
    const [active, setActive] = useState(0);
    const needle = text.trim().toLowerCase();

    const every: Command[] = [
        ...ACTIONS,
        ...pipelines.map((pipeline) => ({ id: pipeline.id, group: 'Pipelines', label: pipeline.title, detail: pipeline.area, icon: null, dot: pipeline.color, keys: [], to: `/pipelines/${pipeline.id}` })),
        ...everyPlace.map((place) => ({ id: place.to, group: 'Go to', label: place.label, detail: '', icon: place.icon, dot: '', keys: place.keys, to: place.to }))
    ];
    const commands = every.filter((command) => needle === '' || `${command.label} ${command.detail}`.toLowerCase().includes(needle));
    const groups = [...new Set(commands.map((command) => command.group))];
    const current = Math.min(active, commands.length - 1);

    const close = () => {
        setText('');
        setActive(0);
        onClose();
    };

    const run = (command: Command | undefined) => {
        if(command === undefined) return;
        void navigate(command.to);
        close();
    };

    const onKey = (event: KeyboardEvent) => {
        if(event.key === 'ArrowDown' || event.key === 'ArrowUp'){
            event.preventDefault();
            setActive(Math.max(0, Math.min(commands.length - 1, current + (event.key === 'ArrowDown' ? 1 : -1))));

            return;
        }
        if(event.key === 'Enter') run(commands[current]);
    };

    return (
        <Dialog isOpen={isOpen} onClose={close} label='Command menu'>
            <div className='flex h-12 shrink-0 items-center gap-3 border-b border-line px-4'>
                <Search className='size-4 shrink-0 text-muted' aria-hidden='true' />
                <input
                    autoFocus
                    value={text}
                    onChange={(event) => {
                        setText(event.target.value);
                        setActive(0);
                    }}
                    onKeyDown={onKey}
                    aria-label='Search'
                    placeholder='Find a pipeline or type a command…'
                    className='min-w-0 flex-1 bg-transparent text-[15px] text-foreground outline-none placeholder:text-faint'
                />
                <Keys keys={['Esc']} />
            </div>
            <div className='overflow-y-auto p-1.5'>
                {commands.length === 0 ? <p className='px-3 py-6 text-center text-[13px] text-muted'>Nothing matches “{text}”</p> : null}
                {groups.map((group) => (
                    <div key={group} className='flex flex-col'>
                        <span className='px-2.5 pb-1 pt-2.5 text-[11.5px] font-medium text-faint'>{group}</span>
                        {commands.filter((command) => command.group === group).map((command) => {
                            const index = commands.indexOf(command);
                            const Icon = command.icon;

                            return (
                                <button
                                    key={command.id}
                                    type='button'
                                    onMouseEnter={() => setActive(index)}
                                    onClick={() => run(command)}
                                    className={`flex h-10 items-center gap-3 rounded-md px-2.5 text-left text-[13.5px] ${index === current ? 'bg-pressed text-foreground' : 'text-foreground/85'}`}
                                >
                                    {Icon === null ? null : <Icon className='size-4 shrink-0 text-muted' aria-hidden='true' />}
                                    {command.dot === '' ? null : <span className='grid size-4 shrink-0 place-items-center' aria-hidden='true'><span className='size-2 rounded-[3px]' style={{ backgroundColor: command.dot }} /></span>}
                                    <span className='truncate'>{command.label}</span>
                                    {command.detail === '' ? null : <span className='truncate text-[12.5px] text-muted'>{command.detail}</span>}
                                    {command.keys.length === 0 ? null : <span className='ms-auto'><Keys keys={command.keys} /></span>}
                                </button>
                            );
                        })}
                    </div>
                ))}
            </div>
        </Dialog>
    );
};

export default CommandMenu;
