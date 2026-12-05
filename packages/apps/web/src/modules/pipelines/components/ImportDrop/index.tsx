import { ChangeEvent, DragEvent, useState } from 'react';

export interface Picked{
    name: string;
    files: string[];
    tex: string[];
    others: number;
}

const TEX = /\.(tex|bib|cls|sty|bst)$/i;
const LISTED = 6;

const fromFiles = (files: File[]): Picked => {
    const single = files.length === 1 ? files[0] : null;
    if(single !== null && single.name.toLowerCase().endsWith('.zip')) return { name: single.name, files: [single.name], tex: [], others: 1 };

    const paths = files.map((file) => file.webkitRelativePath === '' ? file.name : file.webkitRelativePath);
    const tex = paths.filter((path) => TEX.test(path));

    return { name: paths[0]?.split('/')[0] ?? 'Selection', files: paths, tex, others: paths.length - tex.length };
};

interface ImportDropProps{
    picked: Picked | null;
    onPick: (picked: Picked) => void;
}

const ImportDrop = ({ picked, onPick }: ImportDropProps) => {
    const [isOver, setOver] = useState(false);

    const choose = (event: ChangeEvent<HTMLInputElement>) => onPick(fromFiles([...event.target.files ?? []]));

    const onDrop = (event: DragEvent) => {
        event.preventDefault();
        setOver(false);
        onPick(fromFiles([...event.dataTransfer.files]));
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
                className={`flex flex-col items-center gap-3 rounded-3xl px-6 py-12 text-center transition-[background-color,box-shadow] ${isOver ? 'bg-foreground/[0.06] shadow-[inset_0_0_0_2px_var(--foreground)]' : 'bg-foreground/[0.04]'}`}
            >
                <span className='text-[17px] font-semibold tracking-[-0.01em] text-foreground'>Drop the project folder or a .zip</span>
                <span className='max-w-[24rem] text-[13.5px] leading-[1.5] text-muted'>The .tex sources, the .bib, the figures and the data behind them. The fleet works on a copy and keeps your template.</span>
                <div className='mt-2 flex flex-wrap justify-center gap-2'>
                    <label className='flex h-9 cursor-pointer items-center rounded-full bg-raised px-4 text-[13px] font-medium text-foreground shadow-[0_0_0_1px_var(--line)] transition-colors hover:bg-band'>
                        Choose a folder
                        <input type='file' className='sr-only' onChange={choose} {...{ webkitdirectory: '' }} />
                    </label>
                    <label className='flex h-9 cursor-pointer items-center rounded-full bg-raised px-4 text-[13px] font-medium text-foreground shadow-[0_0_0_1px_var(--line)] transition-colors hover:bg-band'>
                        Choose a .zip
                        <input type='file' accept='.zip' className='sr-only' onChange={choose} />
                    </label>
                </div>
            </div>
            {picked === null ? null : (
                <div className='rounded-2xl bg-foreground/[0.04] px-4 py-3 text-[13px]'>
                    <p className='font-medium text-foreground'>{picked.name}</p>
                    {picked.tex.length === 0 ? (
                        <p className='mt-1 text-muted'>The archive is unpacked in the workspace, where the reader finds the main .tex file.</p>
                    ) : (
                        <ul className='mt-2 flex flex-col gap-0.5 text-[12px] text-muted'>
                            {picked.tex.slice(0, LISTED).map((path) => <li key={path}>{path}</li>)}
                            <li className='text-faint'>{picked.tex.length > LISTED ? `${picked.tex.length - LISTED} more sources and ` : ''}{picked.others} other files</li>
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
};

export default ImportDrop;
