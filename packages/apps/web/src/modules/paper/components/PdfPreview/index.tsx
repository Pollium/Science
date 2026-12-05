import PdfPage from '@/modules/paper/components/PdfPage';
import { OpenPdf, openPdf } from '@/modules/paper/utils/pdf';
import { useEffect, useRef, useState } from 'react';

const GUTTER = 32;
const MAX_WIDTH = 860;

const PdfPreview = ({ url }: { url: string }) => {
    const [pdf, setPdf] = useState<OpenPdf | null>(null);
    const [isFailed, setFailed] = useState(false);
    const [width, setWidth] = useState(0);
    const frame = useRef<HTMLDivElement>(null);
    const shown = useRef<OpenPdf | null>(null);

    useEffect(() => {
        let isLive = true;
        void openPdf(url).then((next) => {
            if(!isLive){
                void next.close();
                return;
            }
            const previous = shown.current;
            shown.current = next;
            setPdf(next);
            setFailed(false);
            if(previous !== null) window.setTimeout(() => void previous.close(), 1_000);
        }, () => {
            if(isLive) setFailed(true);
        });

        return () => {
            isLive = false;
        };
    }, [url]);

    useEffect(() => () => {
        void shown.current?.close();
    }, []);

    useEffect(() => {
        const node = frame.current;
        if(node === null) return;
        const measure = () => setWidth(Math.min(MAX_WIDTH, Math.floor(node.clientWidth - GUTTER)));
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(node);

        return () => observer.disconnect();
    }, []);

    return (
        <div ref={frame} className='min-h-0 flex-1 overflow-y-auto px-4 py-4'>
            {isFailed && pdf === null ? <p className='px-2 py-10 text-center text-[13px] text-muted'>Nothing to preview yet. Compile the paper to build it.</p> : null}
            {pdf === null ? null : (
                <div className='flex flex-col gap-3'>
                    {Array.from({ length: pdf.document.numPages }, (_, index) => <PdfPage key={index} pdf={pdf.document} pageNumber={index + 1} width={width} />)}
                </div>
            )}
        </div>
    );
};

export default PdfPreview;
