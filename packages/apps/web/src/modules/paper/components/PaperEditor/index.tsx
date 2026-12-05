import CommentRail from '@/modules/paper/components/CommentRail';
import FileTree from '@/modules/paper/components/FileTree';
import Lazo from '@/modules/paper/components/Lazo';
import PdfPreview from '@/modules/paper/components/PdfPreview';
import SourceEditor from '@/modules/paper/components/SourceEditor';
import { useMargin } from '@/modules/paper/hooks/use-margin';
import { Decision } from '@/modules/paper/utils/decisions';
import { languageOf, monaco } from '@/modules/paper/utils/monaco';
import { Proposal, ProposalStatus, Target, targetOf } from '@/modules/paper/utils/proposal';
import { Remarks } from '@/modules/paper/utils/remarks';
import { latexOf } from '@/modules/paper/utils/rewrite';
import { nameOf, treeOf } from '@/modules/paper/utils/tree';
import { compile, fileUrl, filesOf, pdfUrl, readText, writeText } from '@/modules/paper/utils/workspace';
import { WRITER_MODEL, WRITER_TOKENS, cleaned, writerMessages } from '@/modules/paper/utils/writer';
import { gateways } from '@/mock/gateways';
import Composer, { ComposerTurn } from '@/shared/components/Composer';
import Empty from '@/shared/components/Empty';
import Keys from '@/shared/components/Keys';
import Shimmer from '@/shared/components/Shimmer';
import Tool from '@/shared/components/Tool';
import ViewTabs from '@/shared/components/ViewTabs';
import { chatFilesOf } from '@/shared/utils/files';
import { stream } from '@/shared/utils/gateway';
import { modelLabel } from '@/shared/utils/models';
import { ScrollShadow, toast } from '@heroui/react';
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
    changed: () => void;
    selected: () => void;
    clicked: (position: monaco.IPosition | null) => void;
    save: () => void;
    prompt: () => void;
    start: (found: WorkspaceFile[]) => void;
}

interface ProposalKeys{
    ready: monaco.editor.IContextKey<boolean>;
    open: monaco.editor.IContextKey<boolean>;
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
    const [editor, setEditor] = useState<monaco.editor.IStandaloneCodeEditor | null>(null);
    const [files, setFiles] = useState<WorkspaceFile[]>([]);
    const [load, setLoad] = useState<Load>('loading');
    const [openPath, setOpenPath] = useState('');
    const [remarks, setRemarks] = useState<Remarks | null>(null);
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
    const [writerModel, setWriterModel] = useState(WRITER_MODEL);
    const desk = useRef<HTMLDivElement>(null);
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
    const buildingRef = useRef(false);
    const timer = useRef(0);
    const handlers = useRef<Handlers>({ changed: () => undefined, selected: () => undefined, clicked: () => undefined, save: () => undefined, prompt: () => undefined, start: () => undefined });

    const here = comments.filter((comment) => comment.file === openPath && comment.from > 0);
    const elsewhere = comments.filter((comment) => !here.includes(comment));
    const decisionOf = (id: string): Decision => decisions[id] ?? 'open';
    const openIds = comments.filter((comment) => decisionOf(comment.id) === 'open').map((comment) => comment.id);
    const hiddenKey = comments.filter((comment) => decisionOf(comment.id) !== 'open').map((comment) => comment.id).join(',');
    const errors = result?.errors ?? [];
    const errorKey = errors.filter((error) => error.file === openPath).map((error) => error.line).join(',');
    const counts = new Map<string, number>();
    for(const comment of comments.filter((entry) => decisionOf(entry.id) === 'open')) counts.set(comment.file, (counts.get(comment.file) ?? 0) + 1);
    const tree = useMemo(() => treeOf(files), [files]);
    const gateway = gateways[0];

    const margin = useMargin({ editor, remarks, desk, rail, placed: here.map((comment) => comment.id), linked: here.filter((comment) => openIds.includes(comment.id)).map((comment) => comment.id), activeId, isShown: pane === 'comments' });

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
            const isWritten = await writeText(pipelineId, path, model.getValue());
            if(isWritten) savedVersions.current.set(path, versionId);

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
    };

    const onProposal = (view: Proposal, status: ProposalStatus | null) => {
        proposalKeys.current?.ready.set(status === 'ready');
        proposalKeys.current?.open.set(status !== null);
        if(status === null && proposal.current === view) proposal.current = null;
    };

    const openText = async (path: string, line = 0): Promise<void> => {
        const text = models.current.has(path) ? '' : await readText(pipelineId, path);
        if(editor === null) return;
        if(text === null){
            toast(`${nameOf(path)} could not be read from the workspace.`);
            return;
        }
        let model = models.current.get(path);
        if(model === undefined){
            const uri = monaco.Uri.from({ scheme: 'workspace', path: `/${pipelineId}/${path}` });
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
        const model = editor?.getModel() ?? null;
        const chosen = editor === null || model === null ? null : targetOf(model, editor.getSelection());
        if(editor === null || model === null || chosen === null) return;
        proposal.current?.dispose();
        const attached = await chatFilesOf(turn.files);
        const passage = model.getValueInRange(chosen.range);
        const messages = writerMessages({ path: openRef.current, file: model.getValue(), passage, fromLine: chosen.fromLine, toLine: chosen.toLine, request: turn.text, attached });
        const view: Proposal = new Proposal(editor, model, chosen.range, (status) => onProposal(view, status));
        proposal.current = view;
        onProposal(view, 'writing');
        const isCurrent = () => proposal.current === view;
        setWriting(true);
        try{
            const text = cleaned(await stream(writerModel, messages, WRITER_TOKENS, (partial) => {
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

    const decide = (id: string, decision: Decision) => setDecisions((current) => ({ ...current, [id]: decision }));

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
        if(decisionOf(comment.id) === 'applied' && original !== undefined) replace(comment.id, original);
        decide(comment.id, 'open');
    };

    const showComment = (comment: PaperComment) => {
        setActiveId(comment.id);
        void open(comment.file, comment.from);
    };

    useEffect(() => {
        handlers.current = {
            changed: () => {
                refreshUnsaved();
                window.clearTimeout(timer.current);
                timer.current = window.setTimeout(() => void saveAll(), AUTOSAVE_MS);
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
                setPane('comments');
            },
            save: () => void build(),
            prompt: () => prompt.current?.querySelector('textarea')?.focus(),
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
        void filesOf(pipelineId).then((found) => {
            if(!isLive) return;
            setFiles(found ?? []);
            setLoad(found === null ? 'missing' : 'ready');
            if(found !== null) handlers.current.start(found);
        });

        return () => {
            isLive = false;
        };
    }, [pipelineId, editor]);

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
                        <SourceEditor onReady={setEditor} />
                        <div className='pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-3 pb-3 sm:px-5 sm:pb-5'>
                            <div ref={prompt} className='pointer-events-auto w-full max-w-[40rem] rounded-[1.625rem] bg-panel shadow-[0_0_0_1px_var(--line),0_12px_32px_rgba(0,0,0,0.08)]'>
                                <Composer
                                    placeholder={promptHint}
                                    isBusy={isWriting || target === null}
                                    choice={{ label: 'Model', value: writerModel, options: gateway.models, labelOf: modelLabel, onChange: setWriterModel }}
                                    onSend={(turn) => void ask(turn)}
                                />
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
                        {pane === 'preview' ? <PdfPreview url={previewPath === null ? pdfUrl(pipelineId, version) : fileUrl(pipelineId, previewPath)} /> : null}
                        {pane === 'comments' ? (
                            <CommentRail
                                here={here}
                                elsewhere={elsewhere}
                                tops={margin.tops}
                                activeId={activeId}
                                decisions={decisions}
                                railRef={rail}
                                onWheel={(delta) => editor?.setScrollTop(editor.getScrollTop() + delta)}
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
