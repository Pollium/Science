import { LucideIcon } from 'lucide-react';

interface TileProps{
    icon: LucideIcon;
    size?: 'sm' | 'md';
}

const Tile = ({ icon: Icon, size = 'md' }: TileProps) => (
    <span className={`grid shrink-0 place-items-center rounded-md border border-line bg-panel text-muted ${size === 'md' ? 'size-7' : 'size-5'}`}>
        <Icon className={size === 'md' ? 'size-[15px]' : 'size-3'} aria-hidden='true' />
    </span>
);

export default Tile;
