import Switch from '@/shared/components/Switch';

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
        <Switch isOn={isOn} onChange={onChange} />
    </label>
);

export default Toggle;
