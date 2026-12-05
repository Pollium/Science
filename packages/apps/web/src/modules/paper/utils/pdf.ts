import { PDFDocumentProxy } from 'pdfjs-dist';

type PdfJs = typeof import('pdfjs-dist');

let ready: Promise<PdfJs> | null = null;

const pdfjsOf = (): Promise<PdfJs> => {
    ready ??= (async () => {
        const [pdfjs, worker] = await Promise.all([
            import('pdfjs-dist'),
            import('pdfjs-dist/build/pdf.worker.min.mjs?url')
        ]);
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default;

        return pdfjs;
    })();

    return ready;
};

export interface OpenPdf{
    document: PDFDocumentProxy;
    close: () => Promise<void>;
}

export const openPdf = async (url: string): Promise<OpenPdf> => {
    const pdfjs = await pdfjsOf();
    const task = pdfjs.getDocument({ url });
    try{
        return { document: await task.promise, close: () => task.destroy() };
    }catch(error: unknown){
        await task.destroy();
        throw error;
    }
};
