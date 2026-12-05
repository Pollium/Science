import { Lazo as LazoLine } from '@/modules/paper/hooks/use-margin';

const Lazo = ({ lazos }: { lazos: LazoLine[] }) => (
    <svg aria-hidden='true' className='pointer-events-none absolute inset-0 z-10 hidden size-full overflow-visible lg:block'>
        {lazos.map((lazo) => (
            <g key={lazo.id} className={`transition-colors motion-reduce:transition-none ${lazo.isActive ? 'text-foreground/45' : 'text-foreground/15'}`}>
                <path d={lazo.d} fill='none' stroke='currentColor' strokeWidth={1.25} strokeLinecap='round' />
                <circle cx={lazo.x} cy={lazo.y} r={2.75} fill='currentColor' />
            </g>
        ))}
    </svg>
);

export default Lazo;
