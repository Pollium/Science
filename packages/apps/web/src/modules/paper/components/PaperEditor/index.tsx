import CommentRail from '@/modules/paper/components/CommentRail';
import FileTree from '@/modules/paper/components/FileTree';
import Lazo from '@/modules/paper/components/Lazo';
import PdfPreview from '@/modules/paper/components/PdfPreview';
import SourceEditor from '@/modules/paper/components/SourceEditor';
import { useCommentDecision } from '@/modules/paper/hooks/use-comment-decision';
import { useMargin } from '@/modules/paper/hooks/use-margin';
import { languageOf, monaco } from '@/modules/paper/utils/monaco';
import { PdfSource, sourceOf } from '@/modules/paper/utils/pdf';
import { Proposal, ProposalStatus, Target, targetOf } from '@/modules/paper/utils/proposal';
import { Remarks } from '@/modules/paper/utils/remarks';
import { latexOf } from '@/modules/paper/utils/rewrite';
import { foldersOf, nameOf } from '@/modules/paper/utils/tree';
import { compile, entriesOf, fileOf, pdfOf, readText, writeText } from '@/modules/paper/utils/workspace';
import { WRITER_FALLBACK, cleaned, rewrite } from '@/modules/paper/utils/writer';
import Composer, { ComposerTurn } from '@/shared/components/Composer';
import Empty from '@/shared/components/Empty';
import Shimmer from '@/shared/components/Shimmer';
import Tool from '@/shared/components/Tool';
import { chatFilesOf } from '@/shared/utils/files';
import { modelLabel } from '@/shared/utils/models';
import { Dropdown, ScrollShadow, toast } from '@heroui/react';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { gatewayRoutes } from '@science/contracts/gateways/routes';
import { PaperComment } from '@science/contracts/reviews/domain';
import { CompileResult, WorkspaceEntry } from '@science/contracts/workspaces/domain';
import { kindOf } from '@science/contracts/workspaces/files';
import { Check, ChevronDown, FolderTree, MessageSquareText } from 'lucide-react';
import { Fragment, KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react';

interface PaperEditorProps{
    pipelineId: string;
    workspaceId: string;
    comments: PaperComment[];
}

type Load = 'loading' | 'ready' | 'missing';

interface Handlers{
    changed: () => void;
    selected: () => void;
    clicked: (position: monaco.IPosition | null) => void;
    save: () => void;
    prompt: () => void;
    root: () => Promise<WorkspaceEntry[] | null>;
    start: () => Promise<void>;
}

interface ProposalKeys{
    ready: monaco.editor.IContextKey<boolean>;
    open: monaco.editor.IContextKey<boolean>;
}

const AUTOSAVE_MS = 700;
const AUTO_COMPILE_MS = 1_500;
const MAIN = 'paper/main.tex';
const PAPER = 'paper';
const TEX = '.tex';
const WIDE = '(min-width: 80rem)';
const DESKTOP = '(min-width: 64rem)';
const REVIEW_WIDE = '(min-width: 96rem)';
const SPLIT_KEY = 'science.paper.split';
const AUTO_KEY = 'science.paper.auto';
const SPLIT = 0.42;
const MIN_SPLIT = 0.25;
const MAX_SPLIT = 0.7;
const SPLIT_STEP = 0.02;
const EDITOR_ROOM = 320;
const RAIL_ROOM = 304;
const AUTO = 'auto';
const BY_HAND = 'by-hand';
const LOADING: PdfSource = { kind: 'loading' };

const stored = (key: string): string | null => {
    try{
        return localStorage.getItem(key);
    }catch{
        return null;
    }
};

const store = (key: string, value: string): void => {
    try{
        localStorage.setItem(key, value);
    }catch{
        return;
    }
};

const clampSplit = (value: number): number => Math.min(MAX_SPLIT, Math.max(MIN_SPLIT, value));

const storedSplit = (): number => {
    const value = Number(stored(SPLIT_KEY));

    return Number.isFinite(value) && value > 0 ? clampSplit(value) : SPLIT;
};
const PILL = 'flex h-8 shrink-0 items-center gap-2 rounded-full px-3.5 text-[12.5px] transition-colors motion-reduce:transition-none';

const Crumbs = ({ path }: { path: string }) => (
    <p className='flex min-w-0 items-center gap-1.5 truncate text-[12.5px]'>
        {path.split('/').map((part, index, parts) => (
            <Fragment key={`${index}-${part}`}>
                {index === 0 ? null : <span className='hidden text-faint sm:inline'>/</span>}
                <span className={index === parts.length - 1 ? 'truncate text-foreground' : 'hidden text-muted sm:inline'}>{part}</span>
            </Fragment>
        ))}
    </p>
);

const PaperEditor = ({ pipelineId, workspaceId, comments }: PaperEditorProps) => {
    const [editor, setEditor] = useState<monaco.editor.IStandaloneCodeEditor | null>(null);
    const [listing, setListing] = useState<Map<string, WorkspaceEntry[]>>(new Map());
    const [expanded, setExpanded] = useState<Set<string>>(new Set());
    const [load, setLoad] = useState<Load>('loading');
    const [openPath, setOpenPath] = useState('');
    const [remarks, setRemarks] = useState<Remarks | null>(null);
    const [previewPath, setPreviewPath] = useState<string | null>(null);
    const [unsaved, setUnsaved] = useState<Set<string>>(new Set());
    const [isSaving, setSaving] = useState(false);
    const [isBuilding, setBuilding] = useState(false);
    const [result, setResult] = useState<CompileResult | null>(null);
    const [paperPdf, setPaperPdf] = useState<PdfSource>(LOADING);
    const [previewed, setPreviewed] = useState<PdfSource>(LOADING);
    const [isReviewing, setReviewing] = useState(() => comments.length > 0 && window.matchMedia(REVIEW_WIDE).matches);
    const [isSide, setSide] = useState(false);
    const [split, setSplit] = useState(storedSplit);
    const [isResizing, setResizing] = useState(false);
    const [isAuto, setAuto] = useState(() => stored(AUTO_KEY) !== BY_HAND);
    const [isTreeOpen, setTreeOpen] = useState(() => window.matchMedia(WIDE).matches);
    const [activeId, setActiveId] = useState<string | null>(null);
    const [target, setTarget] = useState<Target | null>(null);
    const [isWriting, setWriting] = useState(false);
    const [chosenModel, setChosenModel] = useState<string | null>(null);
    const gateways = useQuery(gatewayRoutes.list).data;
    const roleModels = useQuery(gatewayRoutes.roleModels).data;
    const desk = useRef<HTMLDivElement>(null);
    const queued = useRef(false);
    const rail = useRef<HTMLDivElement>(null);
    const prompt = useRef<HTMLDivElement>(null);
    const models = useRef(new Map<string, monaco.editor.ITextModel>());
    const views = useRef(new Map<string, monaco.editor.ICodeEditorViewState | null>());
    const savedVersions = useRef(new Map<string, number>());
    const allRemarks = useRef(new Map<string, Remarks>());
    const originals = useRef(new Map<string, string>());
    const proposal = useRef<Proposal | null>(null);
    const proposalKeys = useRef<ProposalKeys | null>(null);
    const openRef = useRef('');
    const listed = useRef(new Map<string, WorkspaceEntry[]>());
    const previewRef = useRef<string | null>(null);
    const buildingRef = useRef(false);
    const timer = useRef(0);
    const handlers = useRef<Handlers>({ changed: () => undefined, selected: () => undefined, clicked: () => undefined, save: () => undefined, prompt: () => undefined, root: async () => null, start: async () => undefined });

    const here = comments.filter((comment) => comment.file === openPath && comment.from > 0);
    const pinned = previewPath === null ? [] : comments.filter((comment) => comment.file === previewPath);
    const decide = useCommentDecision(pipelineId);
    const openIds = comments.filter((comment) => comment.decision === 'open').map((comment) => comment.id);
    const hiddenKey = comments.filter((comment) => comment.decision !== 'open').map((comment) => comment.id).join(',');
    const errors = result?.errors ?? [];
    const errorKey = errors.filter((error) => error.file === openPath).map((error) => error.line).join(',');
    const counts = new Map<string, number>();
    for(const comment of comments.filter((entry) => entry.decision === 'open')) counts.set(comment.file, (counts.get(comment.file) ?? 0) + 1);
    const writerModel = chosenModel ?? roleModels?.find((entry) => entry.role === 'writer')?.model ?? WRITER_FALLBACK;
    const writerModels = gateways?.find((gateway) => gateway.isDefault)?.models ?? [writerModel];

    const margin = useMargin({ editor, remarks, desk, rail, placed: here.map((comment) => comment.id), linked: here.filter((comment) => openIds.includes(comment.id)).map((comment) => comment.id), activeId, isShown: isReviewing && window.matchMedia(DESKTOP).matches });

    const dirtyPaths = (): string[] => [...models.current].filter(([path, model]) => model.getAlternativeVersionId() !== savedVersions.current.get(path)).map(([path]) => path);
    const refreshUnsaved = () => setUnsaved(new Set(dirtyPaths()));

    const saveAll = async (): Promise<void> => {
        window.clearTimeout(timer.current);
        const paths = dirtyPaths();
        if(paths.length === 0) return;
        setSaving(true);
        const outcomes = await Promise.all(paths.map(async (path) => {
            const model = models.current.get(path);
            if(model === undefined) return true;
            const versionId = model.getAlternativeVersionId();
            const isWritten = await writeText(workspaceId, path, model.getValue());
            if(isWritten) savedVersions.current.set(path, versionId);

            return isWritten;
        }));
        setSaving(false);
        refreshUnsaved();
        if(outcomes.includes(false)) toast('Some files could not be saved to the workspace.');
    };

    const build = async (): Promise<void> => {
        if(buildingRef.current){
            queued.current = true;
            return;
        }
        buildingRef.current = true;
        setBuilding(true);
        await saveAll();
        const next = await compile(workspaceId);
        buildingRef.current = false;
        setBuilding(false);
        setResult(next);
        void showPaper();
        if(queued.current){
            queued.current = false;
            void build();
        }
    };

    const showPaper = async (): Promise<boolean> => {
        const found = await pdfOf(workspaceId);
        setPaperPdf(sourceOf(found));

        return found !== null;
    };

    const preview = async (path: string | null): Promise<void> => {
        previewRef.current = path;
        setPreviewPath(path);
        if(path === null) return;
        setPreviewed(LOADING);
        const found = sourceOf(await fileOf(workspaceId, path));
        if(previewRef.current === path) setPreviewed(found);
    };

    const chooseAuto = (next: boolean) => {
        setAuto(next);
        store(AUTO_KEY, next ? AUTO : BY_HAND);
    };

    const resize = (event: ReactPointerEvent<HTMLDivElement>) => {
        const area = desk.current?.getBoundingClientRect();
        if(event.button !== 0 || area === undefined) return;
        event.preventDefault();
        setResizing(true);
        let latest = split;
        const most = (area.width - EDITOR_ROOM - (isReviewing ? RAIL_ROOM : 0)) / area.width;
        const move = (next: PointerEvent) => {
            latest = Math.min(clampSplit((area.right - next.clientX) / area.width), Math.max(MIN_SPLIT, most));
            setSplit(latest);
        };
        const stop = () => {
            setResizing(false);
            store(SPLIT_KEY, String(latest));
            window.removeEventListener('pointermove', move);
            window.removeEventListener('pointerup', stop);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', stop);
    };

    const nudge = (event: ReactKeyboardEvent<HTMLDivElement>) => {
        if(event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        const next = clampSplit(split + (event.key === 'ArrowLeft' ? SPLIT_STEP : -SPLIT_STEP));
        setSplit(next);
        store(SPLIT_KEY, String(next));
    };

    const onProposal = (view: Proposal, status: ProposalStatus | null) => {
        proposalKeys.current?.ready.set(status === 'ready');
        proposalKeys.current?.open.set(status !== null);
        if(status === null && proposal.current === view) proposal.current = null;
    };

    const openText = async (path: string, line = 0, isQuiet = false): Promise<boolean> => {
        const text = models.current.has(path) ? '' : await readText(workspaceId, path);
        if(editor === null) return false;
        if(text === null){
            if(!isQuiet) toast(`${nameOf(path)} could not be read from the workspace.`);
            return false;
        }
        let model = models.current.get(path);
        if(model === undefined){
            const uri = monaco.Uri.from({ scheme: 'workspace', path: `/${workspaceId}/${path}` });
            monaco.editor.getModel(uri)?.dispose();
            model = monaco.editor.createModel(text, languageOf(path), uri);
            models.current.set(path, model);
            savedVersions.current.set(path, model.getAlternativeVersionId());
            allRemarks.current.set(path, new Remarks(model, comments.filter((comment) => comment.file === path)));
        }
        if(path !== openRef.current){
            proposal.current?.dispose();
            if(openRef.current !== '') views.current.set(openRef.current, editor.saveViewState());
            editor.setModel(model);
            editor.restoreViewState(views.current.get(path) ?? null);
            openRef.current = path;
            setOpenPath(path);
            setRemarks(allRemarks.current.get(path) ?? null);
            setTarget(targetOf(model, editor.getSelection()));
        }
        if(line > 0){
            editor.setPosition({ lineNumber: line, column: 1 });
            editor.revealLineInCenter(line);
        }
        if(!window.matchMedia(WIDE).matches) setTreeOpen(false);
        reveal(path);
        margin.schedule();

        return true;
    };

    const open = async (path: string, line = 0): Promise<void> => {
        if(kindOf(path) === 'text'){
            await openText(path, line);
            return;
        }
        setSide(true);
        await preview(path);
    };

    const loadFolder = async (folder: string): Promise<WorkspaceEntry[] | null> => {
        if(listed.current.has(folder)) return listed.current.get(folder) ?? null;
        const found = await entriesOf(workspaceId, folder);
        if(found !== null){
            listed.current.set(folder, found);
            setListing(new Map(listed.current));
        }

        return found;
    };

    const reveal = (path: string) => {
        const folders = foldersOf(path);
        setExpanded((current) => new Set([...current, ...folders]));
        for(const folder of folders) void loadFolder(folder);
    };

    const toggleFolder = (folder: string) => {
        const isOpen = expanded.has(folder);
        setExpanded((current) => {
            const next = new Set(current);
            if(isOpen) next.delete(folder);
            else next.add(folder);

            return next;
        });
        if(!isOpen) void loadFolder(folder);
    };

    const ask = async (turn: ComposerTurn): Promise<void> => {
        const model = editor?.getModel() ?? null;
        const chosen = editor === null || model === null ? null : targetOf(model, editor.getSelection());
        if(editor === null || model === null || chosen === null) return;
        proposal.current?.dispose();
        const attached = await chatFilesOf(turn.files);
        const passage = model.getValueInRange(chosen.range);
        const view: Proposal = new Proposal(editor, model, chosen.range, (status) => onProposal(view, status));
        proposal.current = view;
        onProposal(view, 'writing');
        const isCurrent = () => proposal.current === view;
        setWriting(true);
        try{
            const request = { model: writerModel, path: openRef.current, file: model.getValue(), passage, fromLine: chosen.fromLine, toLine: chosen.toLine, request: turn.text, attached };
            const text = cleaned(await rewrite(workspaceId, request, (partial) => {
                if(isCurrent()) view.revise(cleaned(partial), 'writing');
            }));
            if(!isCurrent()) return;
            if(text === passage){
                view.dispose();
                toast('The writer left the passage as it was.');
                return;
            }
            view.revise(text, 'ready');
            view.reveal();
        }catch{
            if(isCurrent()) view.dispose();
            toast('The writer did not answer. Try again in a moment.');
        }finally{
            setWriting(false);
        }
    };

    const replace = (id: string, text: string): boolean => {
        const model = editor?.getModel() ?? null;
        const mark = remarks?.markOf(id);
        if(editor === null || model === null || remarks === null || mark === undefined) return false;
        const start = mark.range.getStartPosition();
        editor.pushUndoStop();
        editor.executeEdits('comment', [{ range: mark.range, text }]);
        editor.pushUndoStop();
        remarks.move(id, monaco.Range.fromPositions(start, model.getPositionAt(model.getOffsetAt(start) + text.length)));

        return true;
    };

    const accept = (comment: PaperComment) => {
        const mark = remarks?.markOf(comment.id);
        const model = editor?.getModel() ?? null;
        if(comment.isRewrite && mark !== undefined && model !== null){
            originals.current.set(comment.id, model.getValueInRange(mark.range));
            if(replace(comment.id, latexOf(comment.proposal))) decide(comment.id, 'applied');
            return;
        }
        decide(comment.id, 'approved');
        toast('Sent to the fleet. The change comes back here as a new comment.');
    };

    const undo = (comment: PaperComment) => {
        const original = originals.current.get(comment.id);
        if(comment.decision === 'applied' && original !== undefined) replace(comment.id, original);
        decide(comment.id, 'open');
    };

    useEffect(() => {
        handlers.current = {
            changed: () => {
                refreshUnsaved();
                window.clearTimeout(timer.current);
                timer.current = isAuto ? window.setTimeout(() => void build(), AUTO_COMPILE_MS) : window.setTimeout(() => void saveAll(), AUTOSAVE_MS);
                handlers.current.selected();
            },
            selected: () => {
                const model = editor?.getModel() ?? null;
                const next = editor === null || model === null ? null : targetOf(model, editor.getSelection());
                if(next?.fromLine !== target?.fromLine || next?.toLine !== target?.toLine) setTarget(next);
            },
            clicked: (position) => {
                const mark = position === null ? undefined : remarks?.markAt(position);
                if(mark === undefined) return;
                setActiveId(mark.id);
                setReviewing(true);
            },
            save: () => void build(),
            prompt: () => prompt.current?.querySelector('textarea')?.focus(),
            root: () => loadFolder(''),
            start: async () => {
                void showPaper().then((isBuilt) => {
                    if(!isBuilt) void build();
                });
                if(openRef.current !== '') return;
                const commented = comments.find((comment) => comment.from > 0)?.file;
                if(commented !== undefined && await openText(commented, 0, true)) return;
                if(await openText(MAIN, 0, true)) return;
                const tex = (await loadFolder(PAPER))?.find((entry) => !entry.isFolder && entry.path.endsWith(TEX));
                if(tex !== undefined) await openText(tex.path);
            }
        };
    });

    useEffect(() => {
        if(editor === null) return;
        const subscriptions = [
            editor.onDidChangeModelContent(() => handlers.current.changed()),
            editor.onDidChangeCursorSelection(() => handlers.current.selected()),
            editor.onMouseDown((event) => handlers.current.clicked(event.target.position))
        ];
        const keys = { ready: editor.createContextKey('paperProposalReady', false), open: editor.createContextKey('paperProposalOpen', false) };
        proposalKeys.current = keys;
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => handlers.current.save());
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyI, () => handlers.current.prompt());
        editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => proposal.current?.accept(), 'paperProposalReady');
        editor.addCommand(monaco.KeyCode.Escape, () => proposal.current?.dispose(), 'paperProposalOpen');
        const known = models.current;

        return () => {
            for(const subscription of subscriptions) subscription.dispose();
            proposal.current?.dispose();
            for(const model of known.values()) model.dispose();
            known.clear();
        };
    }, [editor]);

    useEffect(() => {
        if(editor === null) return;
        let isLive = true;
        void handlers.current.root().then((found) => {
            if(!isLive) return;
            setLoad(found === null ? 'missing' : 'ready');
            if(found !== null) void handlers.current.start();
        });

        return () => {
            isLive = false;
        };
    }, [workspaceId, editor]);

    useEffect(() => {
        remarks?.paint({
            activeId,
            hidden: hiddenKey === '' ? [] : hiddenKey.split(','),
            errorLines: errorKey === '' ? [] : errorKey.split(',').map(Number)
        });
    }, [remarks, activeId, hiddenKey, errorKey]);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            const isMod = event.metaKey || event.ctrlKey;
            const isTyping = event.target instanceof HTMLTextAreaElement && event.target.value.trim() !== '';
            if(event.key === 'Escape' && proposal.current !== null){
                proposal.current.dispose();
                return;
            }
            if(isMod && event.key === 'Enter' && !isTyping && proposal.current?.status === 'ready'){
                event.preventDefault();
                proposal.current.accept();
                return;
            }
            if(event.defaultPrevented || !isMod || event.key.toLowerCase() !== 's') return;
            event.preventDefault();
            handlers.current.save();
        };
        window.addEventListener('keydown', onKey);

        return () => {
            window.removeEventListener('keydown', onKey);
            window.clearTimeout(timer.current);
        };
    }, []);

    if(load === 'missing') return <Empty>The workspace is not reachable. Its files open here once the machine running it is online.</Empty>;

    const lines = target === null ? '' : target.fromLine === target.toLine ? `line ${target.fromLine}` : `lines ${target.fromLine} to ${target.toLine}`;
    const promptHint = target === null ? 'Put the cursor in a paragraph to ask the writer' : `Ask the writer to change ${lines}`;
    const isErrorShown = previewPath === null && errors.length > 0;

    return (
        <div className='flex min-h-[36rem] flex-1 flex-col lg:min-h-0'>
            <div className='flex h-11 shrink-0 items-center gap-2 border-b border-line px-3 sm:px-4'>
                <Tool icon={FolderTree} hint={isTreeOpen ? 'Hide files' : 'Show files'} onPress={() => setTreeOpen(!isTreeOpen)} />
                {openPath === '' ? null : <Crumbs path={openPath} />}
                {isSaving ? <span className='shrink-0 text-[12px] text-faint'>Saving</span> : null}
                {!isSaving && unsaved.size > 0 ? <span className='shrink-0 text-[12px] text-faint'>Edited</span> : null}
                <div className='ms-auto flex shrink-0 items-center gap-2'>
                    {isBuilding ? <Shimmer>Compiling</Shimmer> : null}
                    {!isBuilding && result !== null && result.isOk ? <span className='hidden text-[12px] text-faint sm:inline'>Compiled in {result.seconds} s</span> : null}
                    {!isBuilding && result !== null && !result.isOk ? (
                        <button type='button' onClick={() => { void preview(null); setSide(true); }} className='text-[12.5px] text-stop hover:underline'>
                            {errors.length === 1 ? '1 error' : `${errors.length} errors`}
                        </button>
                    ) : null}
                    {comments.length === 0 ? null : (
                        <button type='button' aria-pressed={isReviewing} onClick={() => setReviewing(!isReviewing)} title={isReviewing ? 'Hide the comments' : 'Show the comments'} className={`${PILL} hidden px-3 lg:flex ${isReviewing ? 'bg-foreground/[0.08] text-foreground' : 'text-muted hover:bg-foreground/10 hover:text-foreground'}`}>
                            <MessageSquareText className='size-[15px]' aria-hidden='true' />
                            Review
                            {openIds.length === 0 ? null : <span className='tabular-nums text-muted'>{openIds.length}</span>}
                        </button>
                    )}
                    <div className='flex h-8 shrink-0 items-stretch overflow-hidden rounded-full bg-foreground text-panel'>
                        <button type='button' onClick={() => void build()} disabled={isBuilding} title='Compile (⌘S)' className='flex items-center ps-3.5 pe-3 text-[12.5px] font-medium transition-colors hover:bg-panel/10 disabled:opacity-60'>
                            Compile
                        </button>
                        <span className='my-2 w-px bg-panel/25' aria-hidden='true' />
                        <Dropdown>
                            <Dropdown.Trigger aria-label='When to compile' className='flex items-center pe-2.5 ps-2 outline-none transition-colors hover:bg-panel/10 focus-visible:bg-panel/15'>
                                <ChevronDown className='size-3.5' aria-hidden='true' />
                            </Dropdown.Trigger>
                            <Dropdown.Popover placement='bottom end' className='min-w-[14rem] rounded-xl border border-line bg-raised'>
                                <Dropdown.Menu aria-label='When to compile' onAction={(key) => chooseAuto(key === AUTO)} className='p-1'>
                                    <Dropdown.Item id={AUTO} textValue='Compile as you type' className='justify-between gap-3 rounded-lg text-[13px]'>
                                        Compile as you type
                                        {isAuto ? <Check className='size-4 shrink-0' aria-hidden='true' /> : null}
                                    </Dropdown.Item>
                                    <Dropdown.Item id={BY_HAND} textValue='Compile only when I ask' className='justify-between gap-3 rounded-lg text-[13px]'>
                                        Compile only when I ask
                                        {isAuto ? null : <Check className='size-4 shrink-0' aria-hidden='true' />}
                                    </Dropdown.Item>
                                </Dropdown.Menu>
                            </Dropdown.Popover>
                        </Dropdown>
                    </div>
                    <button type='button' onClick={() => setSide(!isSide)} className={`${PILL} text-muted hover:bg-foreground/10 hover:text-foreground lg:hidden`}>{isSide ? 'Source' : 'Preview'}</button>
                </div>
            </div>
            <div className='flex min-h-0 flex-1'>
                {isTreeOpen ? (
                    <aside className='flex w-full shrink-0 flex-col border-line bg-panel lg:w-52 lg:border-e'>
                        <FileTree listing={listing} expanded={expanded} openPath={openPath} unsaved={unsaved} counts={counts} onToggle={toggleFolder} onOpen={(path) => void open(path)} />
                    </aside>
                ) : null}
                <div ref={desk} className={`relative min-w-0 flex-1 ${isTreeOpen ? 'hidden lg:flex' : 'flex'}`}>
                    <div className={`relative flex-1 ${isSide ? 'hidden lg:flex' : 'flex'}`}>
                        <section aria-label='Source' className='relative min-w-0 flex-1 bg-panel lg:min-w-[20rem]'>
                            <SourceEditor onReady={setEditor} />
                            <div className='pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-3 pb-3 sm:px-5 sm:pb-5'>
                                <div ref={prompt} className='pointer-events-auto w-full max-w-[40rem] rounded-[1.625rem] bg-panel shadow-[0_0_0_1px_var(--line),0_12px_32px_rgba(0,0,0,0.08)]'>
                                    <Composer
                                        placeholder={promptHint}
                                        isBusy={isWriting || target === null}
                                        choice={{ label: 'Model', value: writerModel, options: writerModels, labelOf: modelLabel, onChange: setChosenModel }}
                                        onSend={(turn) => void ask(turn)}
                                    />
                                </div>
                            </div>
                        </section>
                    </div>
                    {isReviewing ? <Lazo lazos={margin.lazos} /> : null}
                    <div
                        role='separator'
                        aria-orientation='vertical'
                        aria-label='Resize the preview'
                        aria-valuenow={Math.round(split * 100)}
                        aria-valuemin={Math.round(MIN_SPLIT * 100)}
                        aria-valuemax={Math.round(MAX_SPLIT * 100)}
                        tabIndex={0}
                        onPointerDown={resize}
                        onKeyDown={nudge}
                        className={`relative z-10 hidden w-px shrink-0 cursor-col-resize outline-none after:absolute after:inset-y-0 after:-inset-x-1.5 after:content-[''] hover:bg-foreground/30 focus-visible:bg-foreground/40 lg:block ${isResizing ? 'bg-foreground/40' : 'bg-line'}`}
                    />
                    <section aria-label='Preview' style={{ width: `${split * 100}%` }} onPointerDown={(event) => { if(event.target instanceof Element && event.target.closest('article') === null) setActiveId(null); }} className={`relative min-w-0 flex-col bg-band lg:flex lg:flex-initial ${isSide ? 'flex flex-1' : 'hidden'}`}>
                        {isReviewing ? (
                            <CommentRail
                                here={here}
                                pinned={pinned}
                                tops={margin.tops}
                                activeId={activeId}
                                railRef={rail}
                                onWheel={(delta) => editor?.setScrollTop(editor.getScrollTop() + delta)}
                                cardRef={margin.cardRef}
                                onActivate={(comment) => setActiveId(comment.id)}
                                onAccept={accept}
                                onDismiss={(comment) => decide(comment.id, 'dismissed')}
                                onUndo={undo}
                            />
                        ) : null}
                        {isErrorShown ? (
                            <ScrollShadow hideScrollBar size={16} className='max-h-40 shrink-0 border-b border-line bg-panel'>
                                <ul aria-label='Compile errors' className='py-1'>
                                    {errors.map((error) => (
                                        <li key={`${error.file}:${error.line}:${error.message}`}>
                                            <button type='button' disabled={error.file === ''} onClick={() => void open(error.file, error.line)} className='flex w-full items-baseline gap-3 px-4 py-1.5 text-left text-[12.5px] transition-colors enabled:hover:bg-hover'>
                                                {error.file === '' ? null : <span className='shrink-0 text-stop tabular-nums'>{nameOf(error.file)}:{error.line}</span>}
                                                <span className='min-w-0 text-foreground/85'>{error.message}</span>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </ScrollShadow>
                        ) : null}
                        <PdfPreview
                            source={previewPath === null ? paperPdf : previewed}
                            fileName={previewPath === null ? 'paper.pdf' : nameOf(previewPath)}
                            lead={previewPath === null ? null : (
                                <>
                                    <span className='truncate text-muted'>{nameOf(previewPath)}</span>
                                    <button type='button' onClick={() => void preview(null)} className='shrink-0 text-foreground hover:underline'>Show the paper</button>
                                </>
                            )}
                        />
                    </section>
                    {isResizing ? <div aria-hidden='true' className='fixed inset-0 z-50 cursor-col-resize' /> : null}
                </div>
            </div>
        </div>
    );
};

export default PaperEditor;
