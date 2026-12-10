import { Dropdown } from '@heroui/react';

export interface MenuPoint{
    x: number;
    y: number;
}

interface ClusterMenuProps{
    name: string;
    at: MenuPoint | null;
    onClose: () => void;
    onDelete: () => void;
}

const ClusterMenu = ({ name, at, onClose, onDelete }: ClusterMenuProps) => (
    <Dropdown isOpen={at !== null} onOpenChange={(isOpen) => isOpen ? undefined : onClose()}>
        <Dropdown.Trigger aria-label={`Actions for ${name}`} excludeFromTabOrder className='pointer-events-none absolute size-0' style={{ left: at?.x ?? 0, top: at?.y ?? 0 }} />
        <Dropdown.Popover placement='bottom start' offset={4} className='glass min-w-[10rem] rounded-xl border border-line'>
            <Dropdown.Menu aria-label={`Actions for ${name}`} onAction={onDelete} className='p-1'>
                <Dropdown.Item id='delete' textValue='Delete' variant='danger' className='rounded-lg text-[13px]'>Delete</Dropdown.Item>
            </Dropdown.Menu>
        </Dropdown.Popover>
    </Dropdown>
);

export default ClusterMenu;
