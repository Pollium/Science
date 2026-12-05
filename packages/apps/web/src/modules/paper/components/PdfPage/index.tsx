import { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import { useEffect, useRef } from 'react';

const MAX_PIXEL_RATIO = 2;

interface PdfPageProps{
    pdf: PDFDocumentProxy;
    pageNumber: number;
    width: number;
}

const PdfPage = ({ pdf, pageNumber, width }: PdfPageProps) => {
    const canvas = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const node = canvas.current;
        if(node === null || width === 0) return;
        let isLive = true;
        let task: RenderTask | null = null;

        void (async () => {
            try{
                const page = await pdf.getPage(pageNumber);
                if(!isLive) return;
                const natural = page.getViewport({ scale: 1 });
                const scale = width / natural.width;
                const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
                const viewport = page.getViewport({ scale: scale * ratio });
                const scratch = document.createElement('canvas');
                scratch.width = Math.floor(viewport.width);
                scratch.height = Math.floor(viewport.height);
                task = page.render({ canvas: scratch, viewport });
                await task.promise;
                if(!isLive) return;
                node.width = scratch.width;
                node.height = scratch.height;
                node.style.width = `${width}px`;
                node.style.height = `${natural.height * scale}px`;
                node.getContext('2d')?.drawImage(scratch, 0, 0);
            }catch{
                task = null;
            }
        })();

        return () => {
            isLive = false;
            task?.cancel();
        };
    }, [pdf, pageNumber, width]);

    return <canvas ref={canvas} aria-label={`Page ${pageNumber}`} className='mx-auto block rounded-[3px] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08),0_8px_30px_rgba(0,0,0,0.06)]' />;
};

export default PdfPage;
