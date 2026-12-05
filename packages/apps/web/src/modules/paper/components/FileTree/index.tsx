import { Folder, nameOf } from '@/modules/paper/utils/tree';
import { ScrollShadow } from '@heroui/react';
import { ChevronRight } from 'lucide-react';
import { useState } from 'react';

interface FileTreeProps{
    root: Folder;
    openPath: string;
    unsaved: Set<string>;
    counts: Map<string, number>;
    onOpen: (path: string) => void;
}

interface BranchProps extends Omit<FileTreeProps, 'root'>{
    folder: Folder;
    depth: number;
    closed: Set<string>;
    onToggle: (path: string) => void;
}

const ROW = 'flex h-7 w-full items-center gap-1.5 rounded-md pe-2 text-left text-[12.5px] transition-colors';
const INDENT = 12;
const START = 8;

const Branch = ({ folder, depth, closed, onToggle, openPath, unsaved, counts, onOpen }: BranchProps) => (
    <ul className='flex flex-col'>
        {folder.folders.map((child) => {
            const isClosed = closed.has(child.path);

            return (
                <li key={child.path}>
                    <button type='button' aria-expanded={!isClosed} onClick={() => onToggle(child.path)} style={{ paddingInlineStart: START + depth * INDENT }} className={`${ROW} text-muted hover:bg-hover hover:text-foreground`}>
                        <ChevronRight className={`size-3 shrink-0 text-faint transition-transform motion-reduce:transition-none ${isClosed ? '' : 'rotate-90'}`} aria-hidden='true' />
                        <span className='truncate'>{child.name}</span>
                    </button>
                    {isClosed ? null : <Branch folder={child} depth={depth + 1} closed={closed} onToggle={onToggle} openPath={openPath} unsaved={unsaved} counts={counts} onOpen={onOpen} />}
                </li>
            );
        })}
        {folder.files.map((file) => {
            const isOpen = file.path === openPath;
            const count = counts.get(file.path) ?? 0;

            return (
                <li key={file.path}>
                    <button type='button' aria-current={isOpen ? 'page' : undefined} onClick={() => onOpen(file.path)} style={{ paddingInlineStart: START + depth * INDENT + 18 }} className={`${ROW} ${isOpen ? 'bg-pressed text-foreground' : 'text-foreground/80 hover:bg-hover hover:text-foreground'}`}>
                        <span className='min-w-0 flex-1 truncate'>{nameOf(file.path)}</span>
                        {unsaved.has(file.path) ? <span className='size-1.5 shrink-0 rounded-full bg-foreground/50' aria-label='Unsaved' /> : null}
                        {count === 0 ? null : <span className='shrink-0 text-[11.5px] text-faint tabular-nums' aria-label={`${count} open comments`}>{count}</span>}
                    </button>
                </li>
            );
        })}
    </ul>
);

const FileTree = ({ root, ...props }: FileTreeProps) => {
    const [closed, setClosed] = useState<Set<string>>(new Set());
    const toggle = (path: string) => setClosed((current) => {
        const next = new Set(current);
        if(next.has(path)) next.delete(path);
        else next.add(path);

        return next;
    });

    return (
        <nav aria-label='Workspace files' className='flex min-h-0 flex-col'>
            <ScrollShadow hideScrollBar size={24} className='flex min-h-0 flex-1 flex-col px-2 py-3'>
                <Branch folder={root} depth={0} closed={closed} onToggle={toggle} {...props} />
            </ScrollShadow>
        </nav>
    );
};

export default FileTree;
