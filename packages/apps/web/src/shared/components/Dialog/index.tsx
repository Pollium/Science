import { ReactNode, useEffect } from 'react';
import { createPortal } from 'react-dom';

type Placement = 'center' | 'right';

interface DialogProps{
    isOpen: boolean;
    onClose: () => void;
    label: string;
    width?: string;
    placement?: Placement;
    children: ReactNode;
}

const FRAME: Record<Placement, string> = {
    center: 'items-start justify-center px-3 pt-[10vh]',
    right: 'items-stretch justify-end p-2'
};

const PANEL: Record<Placement, string> = {
    center: 'animate-enter max-h-[80vh]',
    right: 'animate-sheet h-full'
};

const Dialog = ({ isOpen, onClose, label, width = 'max-w-[38rem]', placement = 'center', children }: DialogProps) => {
    useEffect(() => {
        if(!isOpen) return;

        const onKey = (event: KeyboardEvent) => {
            if(event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, [isOpen, onClose]);

    if(!isOpen) return null;

    return createPortal(
        <div className={`fixed inset-0 z-50 flex ${FRAME[placement]}`} onMouseDown={onClose}>
            <div
                role='dialog'
                aria-modal='true'
                aria-label={label}
                onMouseDown={(event) => event.stopPropagation()}
                className={`${PANEL[placement]} flex w-full flex-col overflow-hidden rounded-xl border border-line bg-raised/80 shadow-[0_24px_70px_rgba(0,0,0,0.28)] backdrop-blur-2xl backdrop-saturate-150 ${width}`}
            >
                {children}
            </div>
        </div>,
        document.body
    );
};

export default Dialog;
