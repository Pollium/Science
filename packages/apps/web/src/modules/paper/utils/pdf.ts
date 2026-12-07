import { PDFDocumentProxy } from 'pdfjs-dist';

type PdfJs = typeof import('pdfjs-dist');

const WORKER_SERVED_AS_SCRIPT = '?served=javascript';

let ready: Promise<PdfJs> | null = null;

const pdfjsOf = (): Promise<PdfJs> => {
    ready ??= (async () => {
        const [pdfjs, worker] = await Promise.all([
            import('pdfjs-dist'),
            import('pdfjs-dist/build/pdf.worker.min.mjs?url')
        ]);
        pdfjs.GlobalWorkerOptions.workerSrc = `${worker.default}${WORKER_SERVED_AS_SCRIPT}`;

        return pdfjs;
    })();

    return ready;
};

export interface OpenPdf{
    document: PDFDocumentProxy;
    close: () => Promise<void>;
}

export type PdfSource = { kind: 'loading' } | { kind: 'missing' } | { kind: 'ready'; file: Blob };

export const sourceOf = (file: Blob | null): PdfSource => file === null ? { kind: 'missing' } : { kind: 'ready', file };

export const openPdf = async (file: Blob): Promise<OpenPdf> => {
    const pdfjs = await pdfjsOf();
    const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
    try{
        return { document: await task.promise, close: () => task.destroy() };
    }catch(error: unknown){
        await task.destroy();
        throw error;
    }
};
