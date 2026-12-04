import { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

interface StartCardProps{
    to: string;
    icon: LucideIcon;
    title: string;
    detail: string;
}

const StartCard = ({ to, icon: Icon, title, detail }: StartCardProps) => (
    <Link to={to} className='flex flex-col gap-2 rounded-lg border border-line p-4 transition-colors hover:bg-hover'>
        <Icon className='size-4 text-muted' aria-hidden='true' />
        <span className='text-[13px] font-medium text-foreground'>{title}</span>
        <span className='text-[12.5px] leading-[1.5] text-muted'>{detail}</span>
    </Link>
);

export default StartCard;
