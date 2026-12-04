import { OS_LABEL } from '@/modules/clusters/utils/connect';
import { ClusterOs } from '@science/contracts/clusters/domain';

interface OsTabsProps{
    value: ClusterOs;
    onChange: (os: ClusterOs) => void;
}

const SYSTEMS: ClusterOs[] = ['linux', 'macos', 'windows'];

const OsTabs = ({ value, onChange }: OsTabsProps) => (
    <div role='tablist' aria-label='Operating system' className='grid grid-cols-3 gap-1 rounded-lg bg-band p-1'>
        {SYSTEMS.map((os) => (
            <button key={os} type='button' role='tab' aria-selected={value === os} onClick={() => onChange(os)} className={`h-7 rounded-md text-[12.5px] transition-colors ${value === os ? 'bg-raised font-medium text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)]' : 'text-muted hover:text-foreground'}`}>
                {OS_LABEL[os]}
            </button>
        ))}
    </div>
);

export default OsTabs;
