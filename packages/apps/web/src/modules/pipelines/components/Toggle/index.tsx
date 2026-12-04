interface ToggleProps{
    label: string;
    detail: string;
    isOn: boolean;
    onChange: (isOn: boolean) => void;
}

const Toggle = ({ label, detail, isOn, onChange }: ToggleProps) => (
    <label className='flex cursor-pointer items-start gap-3 py-1.5'>
        <input type='checkbox' role='switch' checked={isOn} onChange={(event) => onChange(event.target.checked)} className='peer sr-only' />
        <span className={`mt-0.5 flex h-[18px] w-8 shrink-0 items-center rounded-full p-0.5 transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-foreground/25 ${isOn ? 'bg-foreground' : 'bg-pressed'}`} aria-hidden='true'>
            <span className={`size-3.5 rounded-full bg-panel shadow-sm transition-transform ${isOn ? 'translate-x-[14px]' : ''}`} />
        </span>
        <span className='flex flex-col gap-0.5'>
            <span className='text-[13px] text-foreground'>{label}</span>
            <span className='text-[12.5px] leading-[1.45] text-muted'>{detail}</span>
        </span>
    </label>
);

export default Toggle;
