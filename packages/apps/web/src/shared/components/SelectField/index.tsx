import { ListBox, ListBoxItem, Select } from '@heroui/react';

interface SelectFieldProps{
    label: string;
    value: string;
    options: string[];
    labelOf?: (option: string) => string;
    isDisabled?: boolean;
    onChange: (value: string) => void;
}

const same = (option: string): string => option;

const SelectField = ({ label, value, options, labelOf = same, isDisabled = false, onChange }: SelectFieldProps) => (
    <Select
        aria-label={label}
        value={value}
        isDisabled={isDisabled}
        onChange={(key) => {
            const picked = options.find((option) => option === key);
            if(picked !== undefined) onChange(picked);
        }}
        className='w-[11.5rem] shrink-0'
    >
        <Select.Trigger className='h-7 rounded-md border-0 bg-hover px-2.5 text-[12.5px] shadow-none hover:bg-pressed'>
            <Select.Value className='text-[12.5px]'>{labelOf(value)}</Select.Value>
            <Select.Indicator />
        </Select.Trigger>
        <Select.Popover className='rounded-lg border border-line bg-raised'>
            <ListBox className='p-1'>
                {options.map((option) => (
                    <ListBoxItem key={option} id={option} textValue={labelOf(option)} className='rounded-md text-[12.5px]'>
                        {labelOf(option)}
                    </ListBoxItem>
                ))}
            </ListBox>
        </Select.Popover>
    </Select>
);

export default SelectField;
