interface SwitchProps{
    isOn: boolean;
    label?: string;
    onChange: (isOn: boolean) => void;
}

const Switch = ({ isOn, label, onChange }: SwitchProps) => (
    <span className='relative flex shrink-0'>
        <input type='checkbox' role='switch' aria-label={label} checked={isOn} onChange={(event) => onChange(event.target.checked)} className='peer absolute inset-0 cursor-pointer opacity-0' />
        <span className={`pointer-events-none flex h-[26px] w-[42px] items-center rounded-full p-0.5 transition-colors duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-foreground/25 motion-reduce:transition-none ${isOn ? 'bg-live' : 'bg-foreground/15'}`} aria-hidden='true'>
            <span className={`size-[22px] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.2)] transition-transform duration-200 motion-reduce:transition-none ${isOn ? 'translate-x-4' : ''}`} />
        </span>
    </span>
);

export default Switch;
