import { ReactNode, useEffect } from 'react';

interface DialogProps{
    isOpen: boolean;
    onClose: () => void;
    label: string;
    width?: string;
    children: ReactNode;
}

const Dialog = ({ isOpen, onClose, label, width = 'max-w-[38rem]', children }: DialogProps) => {
    useEffect(() => {
        if(!isOpen) return;

        const onKey = (event: KeyboardEvent) => {
            if(event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, [isOpen, onClose]);

    if(!isOpen) return null;

    return (
        <div className='fixed inset-0 z-50 flex items-start justify-center px-3 pt-[10vh]' onMouseDown={onClose}>
            <div
                role='dialog'
                aria-modal='true'
                aria-label={label}
                onMouseDown={(event) => event.stopPropagation()}
                className={`animate-enter flex max-h-[80vh] w-full flex-col overflow-hidden rounded-xl border border-line bg-raised/80 shadow-[0_24px_70px_rgba(0,0,0,0.28)] backdrop-blur-2xl backdrop-saturate-150 ${width}`}
            >
                {children}
            </div>
        </div>
    );
};

export default Dialog;
