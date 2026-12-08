import { nameOf } from '@/modules/paper/utils/tree';
import { ScrollShadow } from '@heroui/react';
import { WorkspaceEntry } from '@science/contracts/workspaces/domain';
import { ChevronRight } from 'lucide-react';

interface FileTreeProps{
    listing: Map<string, WorkspaceEntry[]>;
    expanded: Set<string>;
    openPath: string;
    unsaved: Set<string>;
    counts: Map<string, number>;
    onToggle: (folder: string) => void;
    onOpen: (path: string) => void;
}

interface BranchProps extends FileTreeProps{
    folder: string;
    depth: number;
}

const ROW = 'flex h-7 w-full items-center gap-1.5 rounded-md pe-2 text-left text-[12.5px] transition-colors';
const INDENT = 12;
const START = 8;

const Branch = ({ folder, depth, ...props }: BranchProps) => {
    const { listing, expanded, openPath, unsaved, counts, onToggle, onOpen } = props;
    const entries = listing.get(folder);
    if(entries === undefined) return <p style={{ paddingInlineStart: START + depth * INDENT + 18 }} className='flex h-7 items-center text-[12px] text-faint'>Loading…</p>;
    if(entries.length === 0) return <p style={{ paddingInlineStart: START + depth * INDENT + 18 }} className='flex h-7 items-center text-[12px] text-faint'>Empty</p>;

    return (
        <ul className='flex flex-col'>
            {entries.map((entry) => {
                if(entry.isFolder){
                    const isOpen = expanded.has(entry.path);

                    return (
                        <li key={entry.path}>
                            <button type='button' aria-expanded={isOpen} onClick={() => onToggle(entry.path)} style={{ paddingInlineStart: START + depth * INDENT }} className={`${ROW} text-muted hover:bg-hover hover:text-foreground`}>
                                <ChevronRight className={`size-3 shrink-0 text-faint transition-transform motion-reduce:transition-none ${isOpen ? 'rotate-90' : ''}`} aria-hidden='true' />
                                <span className='truncate'>{nameOf(entry.path)}</span>
                            </button>
                            {isOpen ? <Branch folder={entry.path} depth={depth + 1} {...props} /> : null}
                        </li>
                    );
                }
                const isOpen = entry.path === openPath;
                const count = counts.get(entry.path) ?? 0;

                return (
                    <li key={entry.path}>
                        <button type='button' aria-current={isOpen ? 'page' : undefined} onClick={() => onOpen(entry.path)} style={{ paddingInlineStart: START + depth * INDENT + 18 }} className={`${ROW} ${isOpen ? 'bg-pressed text-foreground' : 'text-foreground/80 hover:bg-hover hover:text-foreground'}`}>
                            <span className='min-w-0 flex-1 truncate'>{nameOf(entry.path)}</span>
                            {unsaved.has(entry.path) ? <span className='size-1.5 shrink-0 rounded-full bg-foreground/50' aria-label='Unsaved' /> : null}
                            {count === 0 ? null : <span className='shrink-0 text-[11.5px] text-faint tabular-nums' aria-label={`${count} open comments`}>{count}</span>}
                        </button>
                    </li>
                );
            })}
        </ul>
    );
};

const FileTree = (props: FileTreeProps) => (
    <nav aria-label='Workspace files' className='flex min-h-0 flex-col'>
        <ScrollShadow hideScrollBar size={24} className='flex min-h-0 flex-1 flex-col px-2 py-3'>
            <Branch folder='' depth={0} {...props} />
        </ScrollShadow>
    </nav>
);

export default FileTree;
