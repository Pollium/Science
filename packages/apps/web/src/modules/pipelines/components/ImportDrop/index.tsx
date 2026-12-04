import { FileArchive, FolderOpen } from 'lucide-react';
import { ChangeEvent, DragEvent, useState } from 'react';

interface Picked{
    name: string;
    tex: string[];
    others: number;
}

const TEX = /\.(tex|bib|cls|sty|bst)$/i;
const LISTED = 6;

const fromFiles = (files: File[]): Picked => {
    const single = files.length === 1 ? files[0] : null;
    if(single !== null && single.name.toLowerCase().endsWith('.zip')) return { name: single.name, tex: [], others: 1 };

    const paths = files.map((file) => file.webkitRelativePath === '' ? file.name : file.webkitRelativePath);
    const tex = paths.filter((path) => TEX.test(path));

    return { name: paths[0]?.split('/')[0] ?? 'Selection', tex, others: paths.length - tex.length };
};

const ImportDrop = () => {
    const [picked, setPicked] = useState<Picked | null>(null);
    const [isOver, setOver] = useState(false);

    const onPick = (event: ChangeEvent<HTMLInputElement>) => setPicked(fromFiles([...event.target.files ?? []]));

    const onDrop = (event: DragEvent) => {
        event.preventDefault();
        setOver(false);
        setPicked(fromFiles([...event.dataTransfer.files]));
    };

    return (
        <div className='flex flex-col gap-3'>
            <div
                onDragOver={(event) => {
                    event.preventDefault();
                    setOver(true);
                }}
                onDragLeave={() => setOver(false)}
                onDrop={onDrop}
                className={`flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-8 text-center transition-colors ${isOver ? 'border-foreground/40 bg-band' : 'border-line'}`}
            >
                <span className='text-[13px] text-foreground'>Drop the project folder or a .zip here</span>
                <span className='max-w-[26rem] text-[12.5px] leading-[1.5] text-muted'>Everything the paper builds from, the .tex sources, the .bib, figures and the data behind them. The fleet reads it in a fresh workspace and never touches your copy.</span>
                <div className='flex flex-wrap justify-center gap-2'>
                    <label className='flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-line bg-panel px-3 text-[12.5px] hover:bg-hover'>
                        <FolderOpen className='size-4 text-muted' aria-hidden='true' />
                        Choose a folder
                        <input type='file' className='sr-only' onChange={onPick} {...{ webkitdirectory: '' }} />
                    </label>
                    <label className='flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-line bg-panel px-3 text-[12.5px] hover:bg-hover'>
                        <FileArchive className='size-4 text-muted' aria-hidden='true' />
                        Choose a .zip
                        <input type='file' accept='.zip' className='sr-only' onChange={onPick} />
                    </label>
                </div>
            </div>
            {picked === null ? null : (
                <div className='rounded-lg border border-line bg-band p-3 text-[12.5px]'>
                    <p className='font-medium text-foreground'>{picked.name}</p>
                    {picked.tex.length === 0 ? (
                        <p className='mt-1 text-muted'>The archive is unpacked in the workspace, where the reader finds the main .tex file.</p>
                    ) : (
                        <ul className='mt-2 flex flex-col gap-0.5 font-mono text-[11.5px] text-muted'>
                            {picked.tex.slice(0, LISTED).map((path) => <li key={path}>{path}</li>)}
                            <li className='font-sans text-faint'>{picked.tex.length > LISTED ? `${picked.tex.length - LISTED} more sources and ` : ''}{picked.others} other files</li>
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
};

export default ImportDrop;
