import { Dropdown } from '@heroui/react';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { session } from '@pollium/readable-react/session/session';
import { labRoutes } from '@science/contracts/labs/routes';
import { useNavigate } from 'react-router-dom';

const UserMenu = () => {
    const navigate = useNavigate();
    const me = useQuery(labRoutes.me, {}, { staleMs: Infinity });
    const name = me.data?.lab.name ?? 'Research lab';

    const act = (key: string | number) => {
        if(key === 'settings') void navigate('/settings');
        if(key === 'sign-out') session.end();
    };

    return (
        <Dropdown>
            <Dropdown.Trigger aria-label={`${name}, account menu`} className='group flex items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-foreground/30'>
                <span className='max-w-0 overflow-hidden opacity-0 transition-all duration-300 ease-out group-hover:max-w-40 group-hover:opacity-100 motion-reduce:transition-none [@media(hover:none)]:hidden'>
                    <span className='block whitespace-nowrap pe-2.5 text-[13px] font-medium text-foreground'>{name}</span>
                </span>
                <span className='grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[#56B4E9] to-[#009E73] text-[11px] font-semibold text-white' aria-hidden='true'>{name.slice(0, 1)}</span>
            </Dropdown.Trigger>
            <Dropdown.Popover placement='bottom end' className='min-w-[12rem] rounded-xl border border-line bg-raised'>
                <Dropdown.Menu aria-label='Account' onAction={act} className='p-1'>
                    <Dropdown.Item id='settings' textValue='Settings' className='rounded-lg text-[13px]'>Settings</Dropdown.Item>
                    <Dropdown.Item id='sign-out' textValue='Sign out' className='rounded-lg text-[13px]'>Sign out</Dropdown.Item>
                </Dropdown.Menu>
            </Dropdown.Popover>
        </Dropdown>
    );
};

export default UserMenu;
