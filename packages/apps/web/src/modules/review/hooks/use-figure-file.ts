import { openPdf } from '@/modules/paper/utils/pdf';
import { fileOf } from '@/modules/paper/utils/workspace';
import { extensionOf } from '@science/contracts/workspaces/files';
import { PDFDocumentProxy } from 'pdfjs-dist';
import { useEffect, useState } from 'react';

export type FigureFile =
    | { kind: 'loading' }
    | { kind: 'missing' }
    | { kind: 'pdf'; pdf: PDFDocumentProxy; aspect: number }
    | { kind: 'image'; url: string };

interface Opened{
    file: FigureFile;
    release: () => void;
}

interface Loaded{
    key: string;
    file: FigureFile;
}

const PDF = '.pdf';
const IMAGES = new Set(['.svg', '.png', '.jpg', '.jpeg']);
const LOADING: FigureFile = { kind: 'loading' };
const MISSING: Opened = { file: { kind: 'missing' }, release: () => undefined };

const keyOf = (workspaceId: string, path: string): string => `${workspaceId}/${path}`;

const openedPdf = async (blob: Blob): Promise<Opened> => {
    const { document, close } = await openPdf(blob);
    const release = () => void close();
    try{
        const { width, height } = (await document.getPage(1)).getViewport({ scale: 1 });

        return { file: { kind: 'pdf', pdf: document, aspect: width / height }, release };
    }catch(error: unknown){
        release();
        throw error;
    }
};

const openedImage = (blob: Blob): Opened => {
    const url = URL.createObjectURL(blob);

    return { file: { kind: 'image', url }, release: () => URL.revokeObjectURL(url) };
};

const openedOf = async (workspaceId: string, path: string): Promise<Opened> => {
    const extension = extensionOf(path);
    if(extension !== PDF && !IMAGES.has(extension)) return MISSING;
    const blob = await fileOf(workspaceId, path);
    if(blob === null) return MISSING;
    try{
        return extension === PDF ? await openedPdf(blob) : openedImage(blob);
    }catch{
        return MISSING;
    }
};

export const useFigureFile = (workspaceId: string, path: string): FigureFile => {
    const [loaded, setLoaded] = useState<Loaded | null>(null);

    useEffect(() => {
        let isLive = true;
        let release = MISSING.release;
        void (async () => {
            const opened = await openedOf(workspaceId, path);
            if(!isLive){
                opened.release();
                return;
            }
            release = opened.release;
            setLoaded({ key: keyOf(workspaceId, path), file: opened.file });
        })();

        return () => {
            isLive = false;
            release();
        };
    }, [workspaceId, path]);

    return loaded?.key === keyOf(workspaceId, path) ? loaded.file : LOADING;
};
