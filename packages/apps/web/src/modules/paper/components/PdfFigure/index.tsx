import PdfPage from '@/modules/paper/components/PdfPage';
import { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useRef, useState } from 'react';

interface PdfFigureProps{
    pdf: PDFDocumentProxy;
    aspect: number;
    label: string;
    maxHeight: number;
}

const PdfFigure = ({ pdf, aspect, label, maxHeight }: PdfFigureProps) => {
    const frame = useRef<HTMLDivElement>(null);
    const [room, setRoom] = useState(0);

    useEffect(() => {
        const node = frame.current;
        if(node === null) return;
        const observer = new ResizeObserver(() => setRoom(node.clientWidth));
        observer.observe(node);

        return () => observer.disconnect();
    }, []);

    return (
        <div ref={frame} role='img' aria-label={label} className='w-full'>
            <PdfPage pdf={pdf} pageNumber={1} width={Math.min(room, Math.floor(maxHeight * aspect))} />
        </div>
    );
};

export default PdfFigure;
