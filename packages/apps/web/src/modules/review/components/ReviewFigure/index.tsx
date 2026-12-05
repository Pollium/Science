import PdfFigure from '@/modules/paper/components/PdfFigure';
import { nameOf } from '@/modules/paper/utils/tree';
import { useFigureFile } from '@/modules/review/hooks/use-figure-file';

interface ReviewFigureProps{
    workspaceId: string;
    path: string;
    alt: string;
    maxHeight: number;
}

const NOTE = 'py-6 text-center text-[12.5px] text-ink/55';

const ReviewFigure = ({ workspaceId, path, alt, maxHeight }: ReviewFigureProps) => {
    const file = useFigureFile(workspaceId, path);

    if(file.kind === 'loading') return <p role='status' className={NOTE}>Opening {nameOf(path)}</p>;
    if(file.kind === 'missing') return <p className={NOTE}>{nameOf(path)} could not be read from the workspace.</p>;
    if(file.kind === 'image') return <img src={file.url} alt={alt} style={{ maxHeight }} className='mx-auto block w-full object-contain' />;

    return <PdfFigure pdf={file.pdf} aspect={file.aspect} label={alt} maxHeight={maxHeight} />;
};

export default ReviewFigure;
