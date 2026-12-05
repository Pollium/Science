import CommentRail from '@/modules/paper/components/CommentRail';
import FileTree from '@/modules/paper/components/FileTree';
import Lazo from '@/modules/paper/components/Lazo';
import PdfPreview from '@/modules/paper/components/PdfPreview';
import SourceEditor from '@/modules/paper/components/SourceEditor';
import { useMargin } from '@/modules/paper/hooks/use-margin';
import { Decision } from '@/modules/paper/utils/decisions';
import { latexSetup } from '@/modules/paper/utils/latex';
import { markInit, marksIn, setActiveMark, setErrorLines, setHiddenMarks } from '@/modules/paper/utils/marks';
import { Target, proposalIn, proposalSetup, reviseProposal, setProposal, targetOf } from '@/modules/paper/utils/proposal';
import { latexOf } from '@/modules/paper/utils/rewrite';
import { nameOf, treeOf } from '@/modules/paper/utils/tree';
import { compile, fileUrl, filesOf, pdfUrl, readText, writeText } from '@/modules/paper/utils/workspace';
import { WRITER_MODEL, WRITER_TOKENS, cleaned, writerMessages } from '@/modules/paper/utils/writer';
import Composer, { ComposerTurn } from '@/shared/components/Composer';
import Empty from '@/shared/components/Empty';
import Keys from '@/shared/components/Keys';
import Shimmer from '@/shared/components/Shimmer';
import Tool from '@/shared/components/Tool';
import ViewTabs from '@/shared/components/ViewTabs';
import { stream } from '@/shared/utils/gateway';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { EditorState, Text } from '@codemirror/state';
import { EditorView, ViewUpdate, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from '@codemirror/view';
import { toast } from '@heroui/react';
import { PaperComment } from '@science/contracts/reviews/domain';
import { CompileResult, WorkspaceFile } from '@science/contracts/workspaces/domain';
import { FolderTree } from 'lucide-react';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';

interface PaperEditorProps{
    pipelineId: string;
    comments: PaperComment[];
}

type Pane = 'preview' | 'comments';
type Load = 'loading' | 'ready' | 'missing';

interface Handlers{
    update: (update: ViewUpdate) => void;
    save: () => void;
    prompt: () => void;
    activate: (id: string) => void;
    start: (found: WorkspaceFile[]) => void;
}

const AUTOSAVE_MS = 700;
const MAIN = 'paper/main.tex';
const WIDE = '(min-width: 80rem)';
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

const PaperEditor = ({ pipelineId, comments }: PaperEditorProps) => {
    const [view, setView] = useState<EditorView | null>(null);
    const [files, setFiles] = useState<WorkspaceFile[]>([]);
    const [load, setLoad] = useState<Load>('loading');
    const [openPath, setOpenPath] = useState('');
    const [previewPath, setPreviewPath] = useState<string | null>(null);
    const [unsaved, setUnsaved] = useState<Set<string>>(new Set());
    const [isSaving, setSaving] = useState(false);
    const [isBuilding, setBuilding] = useState(false);
    const [result, setResult] = useState<CompileResult | null>(null);
    const [version, setVersion] = useState(0);
    const [pane, setPane] = useState<Pane>(comments.length === 0 ? 'preview' : 'comments');
    const [isSide, setSide] = useState(false);
    const [isTreeOpen, setTreeOpen] = useState(() => window.matchMedia(WIDE).matches);
    const [activeId, setActiveId] = useState<string | null>(null);
    const [decisions, setDecisions] = useState<Record<string, Decision>>({});
    const [target, setTarget] = useState<Target | null>(null);
    const [isWriting, setWriting] = useState(false);
    const desk = useRef<HTMLDivElement>(null);
    const rail = useRef<HTMLDivElement>(null);
    const states = useRef(new Map<string, EditorState>());
    const saved = useRef(new Map<string, string>());
    const originals = useRef(new Map<string, string>());
    const openRef = useRef('');
    const buildingRef = useRef(false);
    const timer = useRef(0);
    const handlers = useRef<Handlers>({ update: () => undefined, save: () => undefined, prompt: () => undefined, activate: () => undefined, start: () => undefined });
    const prompt = useRef<HTMLDivElement>(null);

    const here = comments.filter((comment) => comment.file === openPath && comment.from > 0);
    const elsewhere = comments.filter((comment) => !here.includes(comment));
    const decisionOf = (id: string): Decision => decisions[id] ?? 'open';
    const openIds = comments.filter((comment) => decisionOf(comment.id) === 'open').map((comment) => comment.id);
    const hiddenIds = comments.filter((comment) => decisionOf(comment.id) !== 'open').map((comment) => comment.id);
    const hiddenKey = hiddenIds.join(',');
    const errors = result?.errors ?? [];
    const errorLinesOf = (path: string): number[] => errors.filter((error) => error.file === path).map((error) => error.line);
    const counts = new Map<string, number>();
    for(const comment of comments.filter((entry) => decisionOf(entry.id) === 'open')) counts.set(comment.file, (counts.get(comment.file) ?? 0) + 1);
    const tree = useMemo(() => treeOf(files), [files]);

    const margin = useMargin({ view, desk, rail, placed: here.map((comment) => comment.id), linked: here.filter((comment) => openIds.includes(comment.id)).map((comment) => comment.id), activeId, isShown: pane === 'comments' });

    const stateOf = (path: string): EditorState | undefined => path === openRef.current && view !== null ? view.state : states.current.get(path);
    const dirtyPaths = (): string[] => [...saved.current.keys()].filter((path) => stateOf(path)?.doc.toString() !== saved.current.get(path));
    const refreshUnsaved = () => setUnsaved(new Set(dirtyPaths()));

    const saveAll = async (): Promise<void> => {
        window.clearTimeout(timer.current);
        const paths = dirtyPaths();
        if(paths.length === 0) return;
        setSaving(true);
        const outcomes = await Promise.all(paths.map(async (path) => {
            const text = stateOf(path)?.doc.toString() ?? '';
            const isWritten = await writeText(pipelineId, path, text);
            if(isWritten) saved.current.set(path, text);

            return isWritten;
        }));
        setSaving(false);
        refreshUnsaved();
        if(outcomes.includes(false)) toast('Some files could not be saved to the workspace.');
    };

    const build = async (): Promise<void> => {
        if(buildingRef.current) return;
        buildingRef.current = true;
        setBuilding(true);
        await saveAll();
        const next = await compile(pipelineId);
        buildingRef.current = false;
        setBuilding(false);
        setResult(next);
        setVersion((current) => current + 1);
        view?.dispatch({ effects: setErrorLines.of(next.errors.filter((error) => error.file === openRef.current).map((error) => error.line)) });
    };

    const createState = (text: string, path: string): EditorState => EditorState.create({
        doc: text,
        extensions: [
            lineNumbers(),
            highlightActiveLineGutter(),
            highlightActiveLine(),
            drawSelection(),
            history(),
            keymap.of([{ key: 'Mod-s', preventDefault: true, run: () => { handlers.current.save(); return true; } }, { key: 'Mod-i', preventDefault: true, run: () => { handlers.current.prompt(); return true; } }, indentWithTab, ...defaultKeymap, ...historyKeymap]),
            latexSetup,
            proposalSetup,
            markInit(Text.of(text.split('\n')), comments.filter((comment) => comment.file === path).map((comment) => ({ id: comment.id, from: comment.from, to: comment.to })), errorLinesOf(path)),
            EditorView.updateListener.of((update) => handlers.current.update(update)),
            EditorView.domEventHandlers({
                mousedown: (event, target) => {
                    const position = target.posAtCoords({ x: event.clientX, y: event.clientY });
                    const mark = position === null ? undefined : marksIn(target).find((entry) => entry.from <= position && position <= entry.to);
                    if(mark !== undefined) handlers.current.activate(mark.id);

                    return false;
                }
            })
        ]
    });

    const openText = async (path: string, line = 0): Promise<void> => {
        const text = stateOf(path) === undefined ? await readText(pipelineId, path) : '';
        if(view === null) return;
        if(text === null){
            toast(`${nameOf(path)} could not be read from the workspace.`);
            return;
        }
        let state = stateOf(path);
        if(state === undefined){
            saved.current.set(path, text);
            state = createState(text, path);
        }
        if(path !== openRef.current){
            if(proposalIn(view)?.status === 'writing') view.dispatch({ effects: setProposal.of(null) });
            if(openRef.current !== '') states.current.set(openRef.current, view.state);
            view.setState(state);
            openRef.current = path;
            setOpenPath(path);
            setTarget(targetOf(state));
        }
        view.dispatch({ effects: [setActiveMark.of(activeId), setHiddenMarks.of(hiddenIds), setErrorLines.of(errorLinesOf(path))] });
        if(line > 0){
            const target = view.state.doc.line(Math.min(line, view.state.doc.lines));
            view.dispatch({ selection: { anchor: target.from }, effects: EditorView.scrollIntoView(target.from, { y: 'center' }) });
        }
        if(!window.matchMedia(WIDE).matches) setTreeOpen(false);
        margin.schedule();
    };

    const open = async (path: string, line = 0): Promise<void> => {
        const file = files.find((entry) => entry.path === path);
        if(file === undefined) return;
        if(file.isText){
            await openText(path, line);
            return;
        }
        setPreviewPath(path);
        setPane('preview');
        setSide(true);
    };

    const ask = async (turn: ComposerTurn): Promise<void> => {
        const chosen = view === null ? null : targetOf(view.state);
        if(view === null || chosen === null) return;
        const path = openRef.current;
        const passage = view.state.sliceDoc(chosen.from, chosen.to);
        const messages = writerMessages({ path, file: view.state.doc.toString(), passage, fromLine: chosen.fromLine, toLine: chosen.toLine, request: turn.text });
        const isHere = () => openRef.current === path;
        view.dispatch({ effects: setProposal.of({ from: chosen.from, to: chosen.to, text: '', status: 'writing' }) });
        setWriting(true);
        try{
            const text = cleaned(await stream(WRITER_MODEL, messages, WRITER_TOKENS, (partial) => {
                if(isHere()) view.dispatch({ effects: reviseProposal.of({ text: cleaned(partial), status: 'writing' }) });
            }));
            if(!isHere()) return;
            if(text === passage){
                view.dispatch({ effects: setProposal.of(null) });
                toast('The writer left the passage as it was.');
                return;
            }
            view.dispatch({ effects: reviseProposal.of({ text, status: 'ready' }) });
            requestAnimationFrame(() => view.dom.querySelector('.cm-proposal')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
        }catch{
            if(isHere()) view.dispatch({ effects: setProposal.of(null) });
            toast('The writer did not answer. Try again in a moment.');
        }finally{
            setWriting(false);
        }
    };

    const decide = (id: string, decision: Decision) => setDecisions((current) => ({ ...current, [id]: decision }));
    const markOf = (id: string) => view === null ? undefined : marksIn(view).find((mark) => mark.id === id);

    const accept = (comment: PaperComment) => {
        const mark = markOf(comment.id);
        if(comment.isRewrite && view !== null && mark !== undefined){
            originals.current.set(comment.id, view.state.sliceDoc(mark.from, mark.to));
            view.dispatch({ changes: { from: mark.from, to: mark.to, insert: latexOf(comment.proposal) } });
            decide(comment.id, 'applied');
            return;
        }
        decide(comment.id, 'approved');
        toast('Sent to the fleet. The change comes back here as a new comment.');
    };

    const undo = (comment: PaperComment) => {
        const mark = markOf(comment.id);
        const original = originals.current.get(comment.id);
        if(decisionOf(comment.id) === 'applied' && view !== null && mark !== undefined && original !== undefined) view.dispatch({ changes: { from: mark.from, to: mark.to, insert: original } });
        decide(comment.id, 'open');
    };

    const showComment = (comment: PaperComment) => {
        setActiveId(comment.id);
        void open(comment.file, comment.from);
    };

    useEffect(() => {
        handlers.current = {
            update: (update) => {
                if(update.docChanged || update.selectionSet){
                    const next = targetOf(update.state);
                    if(next?.fromLine !== target?.fromLine || next?.toLine !== target?.toLine) setTarget(next);
                }
                if(update.docChanged){
                    refreshUnsaved();
                    window.clearTimeout(timer.current);
                    timer.current = window.setTimeout(() => void saveAll(), AUTOSAVE_MS);
                }
                if(update.docChanged || update.geometryChanged || update.viewportChanged || update.heightChanged) margin.schedule();
            },
            save: () => void build(),
            prompt: () => prompt.current?.querySelector('textarea')?.focus(),
            activate: (id) => {
                setActiveId(id);
                setPane('comments');
            },
            start: (found) => {
                const first = comments.find((comment) => comment.from > 0 && found.some((file) => file.path === comment.file));
                const fallback = found.some((file) => file.path === MAIN) ? MAIN : found.find((file) => file.isText)?.path;
                const path = first?.file ?? fallback;
                if(path !== undefined && openRef.current === '') void openText(path);
                void build();
            }
        };
    });

    useEffect(() => {
        if(view === null) return;
        let isLive = true;
        void filesOf(pipelineId).then((found) => {
            if(!isLive) return;
            setFiles(found ?? []);
            setLoad(found === null ? 'missing' : 'ready');
            if(found !== null) handlers.current.start(found);
        });

        return () => {
            isLive = false;
        };
    }, [pipelineId, view]);

    useEffect(() => {
        view?.dispatch({ effects: setActiveMark.of(activeId) });
    }, [view, activeId]);

    useEffect(() => {
        view?.dispatch({ effects: setHiddenMarks.of(hiddenKey === '' ? [] : hiddenKey.split(',')) });
    }, [view, hiddenKey]);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if(event.defaultPrevented || !(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 's') return;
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
    const isErrorShown = pane === 'preview' && previewPath === null && errors.length > 0;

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
                        <button type='button' onClick={() => { setPane('preview'); setPreviewPath(null); setSide(true); }} className='text-[12.5px] text-stop hover:underline'>
                            {errors.length === 1 ? '1 error' : `${errors.length} errors`}
                        </button>
                    ) : null}
                    <button type='button' onClick={() => void build()} disabled={isBuilding} className={`${PILL} bg-foreground font-medium text-panel hover:opacity-90 disabled:opacity-60`}>
                        Compile
                        <span className='hidden opacity-70 md:inline'><Keys keys={['⌘', 'S']} /></span>
                    </button>
                    <button type='button' onClick={() => setSide(!isSide)} className={`${PILL} text-muted hover:bg-foreground/10 hover:text-foreground lg:hidden`}>{isSide ? 'Source' : 'Preview'}</button>
                </div>
            </div>
            <div className='flex min-h-0 flex-1'>
                {isTreeOpen ? (
                    <aside className='flex w-full shrink-0 flex-col border-line bg-panel lg:w-52 lg:border-e'>
                        <FileTree root={tree} openPath={openPath} unsaved={unsaved} counts={counts} onOpen={(path) => void open(path)} />
                    </aside>
                ) : null}
                <div ref={desk} className={`relative min-w-0 flex-1 ${isTreeOpen ? 'hidden lg:flex' : 'flex'}`}>
                    <section aria-label='Source' className={`relative min-w-0 flex-1 bg-panel ${isSide ? 'hidden lg:block' : ''}`}>
                        <SourceEditor onReady={setView} />
                        <div className='pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-3 pb-3 sm:px-5 sm:pb-5'>
                            <div ref={prompt} className='pointer-events-auto w-full max-w-[38rem] rounded-[1.625rem] bg-panel shadow-[0_0_0_1px_var(--line),0_12px_32px_rgba(0,0,0,0.08)]'>
                                <Composer placeholder={promptHint} isBusy={isWriting || target === null} canAttach={false} onSend={(turn) => void ask(turn)} />
                            </div>
                        </div>
                    </section>
                    <section aria-label='Preview and comments' className={`min-w-0 flex-col border-line bg-band lg:flex lg:w-[46%] lg:max-w-[52rem] lg:shrink-0 lg:border-s ${isSide ? 'flex flex-1' : 'hidden'}`}>
                        <header className='flex h-10 shrink-0 items-center gap-2 border-b border-line px-3'>
                            <ViewTabs value={pane} options={[{ id: 'preview', label: 'Preview' }, { id: 'comments', label: 'Comments', count: openIds.length === 0 ? undefined : String(openIds.length) }]} onChange={setPane} />
                            {pane === 'preview' && previewPath !== null ? (
                                <span className='ms-auto flex min-w-0 items-center gap-2 text-[12.5px]'>
                                    <span className='truncate text-muted'>{nameOf(previewPath)}</span>
                                    <button type='button' onClick={() => setPreviewPath(null)} className='shrink-0 text-foreground hover:underline'>Show the paper</button>
                                </span>
                            ) : null}
                        </header>
                        {isErrorShown ? (
                            <ul aria-label='Compile errors' className='max-h-40 shrink-0 overflow-y-auto border-b border-line bg-panel py-1'>
                                {errors.map((error) => (
                                    <li key={`${error.file}:${error.line}:${error.message}`}>
                                        <button type='button' disabled={error.file === ''} onClick={() => void open(error.file, error.line)} className='flex w-full items-baseline gap-3 px-4 py-1.5 text-left text-[12.5px] transition-colors enabled:hover:bg-hover'>
                                            {error.file === '' ? null : <span className='shrink-0 text-stop tabular-nums'>{nameOf(error.file)}:{error.line}</span>}
                                            <span className='min-w-0 text-foreground/85'>{error.message}</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        ) : null}
                        {pane === 'preview' ? <PdfPreview url={previewPath === null ? pdfUrl(pipelineId, version) : fileUrl(pipelineId, previewPath)} /> : null}
                        {pane === 'comments' ? (
                            <CommentRail
                                here={here}
                                elsewhere={elsewhere}
                                tops={margin.tops}
                                activeId={activeId}
                                decisions={decisions}
                                railRef={rail}
                                onWheel={(delta) => view?.scrollDOM.scrollBy({ top: delta })}
                                cardRef={margin.cardRef}
                                onActivate={(comment) => setActiveId(comment.id)}
                                onOpen={showComment}
                                onAccept={accept}
                                onDismiss={(comment) => decide(comment.id, 'dismissed')}
                                onUndo={undo}
                            />
                        ) : null}
                    </section>
                    {pane === 'comments' ? <Lazo lazos={margin.lazos} /> : null}
                </div>
            </div>
        </div>
    );
};

export default PaperEditor;
