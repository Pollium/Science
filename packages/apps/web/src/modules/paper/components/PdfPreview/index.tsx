import PdfPage from '@/modules/paper/components/PdfPage';
import { OpenPdf, PdfSource, openPdf } from '@/modules/paper/utils/pdf';
import Tool from '@/shared/components/Tool';
import { Download, Minus, Plus } from 'lucide-react';
import { ReactNode, useEffect, useRef, useState } from 'react';

interface PdfPreviewProps{
    source: PdfSource;
    fileName: string;
    lead: ReactNode;
}

const GUTTER = 32;
const SETTLE_MS = 120;
const CSS_PER_POINT = 96 / 72;
const PERCENT = 100;
const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2, 3];
const TOP_SHARE = 0.3;

const PdfPreview = ({ source, fileName, lead }: PdfPreviewProps) => {
    const [pdf, setPdf] = useState<OpenPdf | null>(null);
    const [isFailed, setFailed] = useState(false);
    const [room, setRoom] = useState(0);
    const [pointWidth, setPointWidth] = useState(0);
    const [zoom, setZoom] = useState<number | null>(null);
    const [page, setPage] = useState(1);
    const frame = useRef<HTMLDivElement>(null);
    const shown = useRef<OpenPdf | null>(null);
    const pages = pdf?.document.numPages ?? 0;
    const fitScale = pointWidth === 0 ? 1 : room / (pointWidth * CSS_PER_POINT);
    const scale = zoom ?? fitScale;
    const width = zoom === null ? room : Math.round(pointWidth * CSS_PER_POINT * zoom);
    const file = source.kind === 'ready' ? source.file : null;

    useEffect(() => {
        if(file === null) return;
        let isLive = true;
        void openPdf(file).then(async (next) => {
            if(!isLive){
                void next.close();
                return;
            }
            const first = await next.document.getPage(1);
            const previous = shown.current;
            shown.current = next;
            setPointWidth(first.getViewport({ scale: 1 }).width);
            setPdf(next);
            setFailed(false);
            if(previous !== null) window.setTimeout(() => void previous.close(), 1_000);
        }, () => {
            if(isLive) setFailed(true);
        });

        return () => {
            isLive = false;
        };
    }, [file]);

    useEffect(() => () => {
        void shown.current?.close();
    }, []);

    useEffect(() => {
        const node = frame.current;
        if(node === null) return;
        let wait = 0;
        const measure = () => setRoom(Math.floor(node.clientWidth - GUTTER));
        const settle = () => {
            window.clearTimeout(wait);
            wait = window.setTimeout(measure, SETTLE_MS);
        };
        measure();
        const observer = new ResizeObserver(settle);
        observer.observe(node);

        return () => {
            observer.disconnect();
            window.clearTimeout(wait);
        };
    }, []);

    const follow = () => {
        const node = frame.current;
        if(node === null) return;
        const mark = node.scrollTop + node.clientHeight * TOP_SHARE;
        const canvases = [...node.querySelectorAll('canvas')];
        const index = canvases.findLastIndex((canvas) => canvas.offsetTop <= mark);
        const next = Math.max(1, index + 1);
        if(next !== page) setPage(next);
    };

    const save = () => {
        if(file === null) return;
        const link = document.createElement('a');
        link.href = URL.createObjectURL(file);
        link.download = fileName;
        link.click();
        URL.revokeObjectURL(link.href);
    };

    const step = (direction: 1 | -1) => {
        const next = direction === 1 ? ZOOMS.find((entry) => entry > scale + 0.01) : ZOOMS.findLast((entry) => entry < scale - 0.01);
        if(next !== undefined) setZoom(next);
    };

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <div className='flex h-10 shrink-0 items-center gap-1 border-b border-line px-3'>
                <div className='flex min-w-0 flex-1 items-center gap-2 text-[12.5px]'>
                    {lead}
                    {pages === 0 ? null : <span className='shrink-0 text-muted tabular-nums'>Page {Math.min(page, pages)} of {pages}</span>}
                </div>
                <Tool icon={Minus} hint='Zoom out' isDisabled={pdf === null || scale <= ZOOMS[0]} onPress={() => step(-1)} />
                <button type='button' disabled={pdf === null} onClick={() => setZoom(null)} title='Fit to width' className={`h-7 min-w-[3.25rem] rounded-md px-1.5 text-[12.5px] tabular-nums transition-colors disabled:opacity-50 ${zoom === null ? 'text-foreground' : 'text-muted hover:bg-hover hover:text-foreground'}`}>
                    {zoom === null ? 'Fit' : `${Math.round(scale * PERCENT)}%`}
                </button>
                <Tool icon={Plus} hint='Zoom in' isDisabled={pdf === null || scale >= ZOOMS[ZOOMS.length - 1]} onPress={() => step(1)} />
                <button type='button' onClick={save} disabled={pdf === null || file === null} aria-label='Download the PDF' title='Download the PDF' className='ms-1 grid size-7 shrink-0 place-items-center rounded-md text-muted transition-colors hover:bg-hover hover:text-foreground disabled:pointer-events-none disabled:opacity-50'>
                    <Download className='size-[15px]' aria-hidden='true' />
                </button>
            </div>
            <div ref={frame} onScroll={follow} className='min-h-0 flex-1 overflow-auto px-4 py-4'>
                {(isFailed || source.kind === 'missing') && pdf === null ? <p className='px-2 py-10 text-center text-[13px] text-muted'>Nothing to preview yet. Compile the paper to build it.</p> : null}
                {pdf === null ? null : (
                    <div className='flex w-fit min-w-full flex-col gap-3'>
                        {Array.from({ length: pages }, (_, index) => <PdfPage key={index} pdf={pdf.document} pageNumber={index + 1} width={width} />)}
                    </div>
                )}
            </div>
        </div>
    );
};

export default PdfPreview;
