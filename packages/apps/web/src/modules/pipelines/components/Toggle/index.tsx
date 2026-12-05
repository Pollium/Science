interface ToggleProps{
    label: string;
    detail: string;
    isOn: boolean;
    onChange: (isOn: boolean) => void;
}

const Toggle = ({ label, detail, isOn, onChange }: ToggleProps) => (
    <label className='flex cursor-pointer items-center gap-4 py-3'>
        <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
            <span className='text-[15px] text-foreground'>{label}</span>
            <span className='text-[13px] leading-[1.45] text-muted'>{detail}</span>
        </span>
        <input type='checkbox' role='switch' checked={isOn} onChange={(event) => onChange(event.target.checked)} className='peer sr-only' />
        <span className={`flex h-[26px] w-[42px] shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 peer-focus-visible:ring-2 peer-focus-visible:ring-foreground/25 motion-reduce:transition-none ${isOn ? 'bg-live' : 'bg-foreground/15'}`} aria-hidden='true'>
            <span className={`size-[22px] rounded-full bg-white shadow-[0_2px_6px_rgba(0,0,0,0.2)] transition-transform duration-200 motion-reduce:transition-none ${isOn ? 'translate-x-4' : ''}`} />
        </span>
    </label>
);

export default Toggle;
