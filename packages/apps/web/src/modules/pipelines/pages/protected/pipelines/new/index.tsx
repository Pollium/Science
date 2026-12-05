import Bar from '@/shared/components/Bar';
import Choice from '@/shared/components/Choice';
import Row from '@/shared/components/Row';
import ImportDrop, { Picked } from '@/modules/pipelines/components/ImportDrop';
import SeedPapers from '@/modules/pipelines/components/SeedPapers';
import Toggle from '@/modules/pipelines/components/Toggle';
import { KIND_LABEL } from '@/modules/pipelines/utils/labels';
import { clusters } from '@/mock/clusters';
import { gateways } from '@/mock/gateways';
import { templates } from '@/mock/templates';
import { useChat } from '@/modules/chats/hooks/use-chats';
import { sourcesOf } from '@/modules/chats/utils/lead';
import { toast } from '@heroui/react';
import { PipelineKind } from '@science/contracts/pipelines/domain';
import { ChevronRight } from 'lucide-react';
import { FormEvent, ReactNode, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

type StepId = 'kind' | 'area' | 'project' | 'template' | 'compute' | 'checks' | 'review';

interface StepCopy{
    label: string;
    title: string;
    note: string;
}

const KINDS: { id: PipelineKind; title: string; detail: string }[] = [
    { id: 'frontier', title: 'Research an open question', detail: 'The fleet surveys the area, finds a question nobody has answered, proves it is open, answers it on your machines and writes the paper.' },
    { id: 'methods', title: 'Write a methods paper', detail: 'The fleet reproduces the published methods first, then builds an alternative and benchmarks it against them on the same data.' },
    { id: 'revision', title: 'Improve a paper you wrote', detail: 'Import the LaTeX project. The fleet questions the argument, the prose, the figures and the citations, and proposes every change as a diff you accept or reject.' }
];

const STEP: Record<StepId, StepCopy> = {
    kind: { label: 'Kind', title: 'What should the fleet do?', note: 'Each kind starts a different fleet of agents.' },
    area: { label: 'Area', title: 'Describe the area', note: 'Say it the way you would to a new student. The papers matter more than the words.' },
    project: { label: 'Paper', title: 'Bring your paper', note: 'A folder or a .zip with the LaTeX sources. The fleet keeps your template and works on a copy.' },
    template: { label: 'Template', title: 'Pick the template', note: 'arXiv by default. The writer follows its page limits and reference style.' },
    compute: { label: 'Compute', title: 'Where it runs', note: 'The machine the containers run on and what the fleet may spend. The runner enforces the limits outside the container, so no agent can raise them.' },
    checks: { label: 'Checks', title: 'When to ask you', note: 'The fleet stops at these points and waits in Review.' },
    review: { label: 'Launch', title: 'Ready to launch', note: 'This is the plan the fleet starts from. Change any part of it first if you need to.' }
};

const SEED_EXAMPLE = ['10.1088/0965-0393/24/5/055007', '10.1103/PhysRevB.73.054104', '10.1073/pnas.1505788112'];
const LAUNCH_TARGET = '/pipelines/gb-diffusion';
const FIELD = 'rounded-md border border-line bg-panel text-[13px] text-foreground outline-none placeholder:text-faint focus:border-foreground/30';

const isKind = (value: string | null): value is PipelineKind => KINDS.some((kind) => kind.id === value);

const stepsOf = (kind: PipelineKind): StepId[] => kind === 'revision'
    ? ['kind', 'project', 'compute', 'checks', 'review']
    : ['kind', 'area', 'template', 'compute', 'checks', 'review'];

const countOf = (value: number, one: string, many: string): string => `${value} ${value === 1 ? one : many}`;

const sentence = (parts: string[]): string => {
    const text = parts.join(', ');

    return text === '' ? 'Never' : `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
};

const NewPipelinePage = () => {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const requested = params.get('kind');
    const chat = useChat(params.get('chat') ?? '');
    const draft = chat?.draft ?? null;
    const [kind, setKind] = useState<PipelineKind>(draft?.kind ?? (isKind(requested) ? requested : 'frontier'));
    const [stepIndex, setStepIndex] = useState(draft !== null || isKind(requested) ? 1 : 0);
    const [area, setArea] = useState(draft === null ? '' : `${draft.area} ${draft.question}`);
    const [seeds, setSeeds] = useState<string[]>(draft?.seeds ?? SEED_EXAMPLE);
    const [picked, setPicked] = useState<Picked | null>(null);
    const [templateId, setTemplateId] = useState('arxiv');
    const [clusterId, setClusterId] = useState('hpc-lab');
    const [budget, setBudget] = useState('400');
    const [gpuHours, setGpuHours] = useState('300');
    const [asksQuestion, setAsksQuestion] = useState(true);
    const [asksFigures, setAsksFigures] = useState(false);
    const [asksDraft, setAsksDraft] = useState(true);
    const files = chat?.turns.flatMap((turn) => turn.files) ?? [];
    const sources = chat === undefined ? [] : sourcesOf(chat);
    const gateway = gateways[0];
    const steps = stepsOf(kind);
    const step = steps[Math.min(stepIndex, steps.length - 1)] ?? 'kind';
    const isLast = step === 'review';
    const isRevision = kind === 'revision';
    const cluster = clusters.find((entry) => entry.id === clusterId);
    const template = templates.find((entry) => entry.id === templateId);
    const asks = [isRevision ? null : asksQuestion ? 'before spending compute on a question' : null, asksFigures ? 'for every figure' : 'for figures it is unsure of', asksDraft ? 'before the paper is final' : null].filter((entry) => entry !== null);
    const blocker = step === 'area' && area.trim() === '' && seeds.length === 0 ? 'Describe the area or add a paper first' : step === 'project' && picked === null ? 'Choose the project first' : null;

    const go = (index: number) => setStepIndex(Math.max(0, Math.min(index, steps.length - 1)));

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if(blocker !== null) return;
        if(!isLast){
            go(stepIndex + 1);
            return;
        }
        toast('In this mockup, launching opens a sample pipeline that has just started its survey.');
        void navigate(LAUNCH_TARGET);
    };

    const chooseKind = (next: PipelineKind) => {
        setKind(next);
        setStepIndex(0);
    };

    const summary: { step: StepId | null; label: string; value: ReactNode }[] = [
        { step: 'kind', label: 'Kind', value: KIND_LABEL[kind] },
        ...(isRevision ? [
            { step: 'project' as const, label: 'Paper', value: picked === null ? 'Not chosen' : `${picked.name}${picked.tex.length === 0 ? '' : `, ${countOf(picked.tex.length, 'source', 'sources')}`}` },
            { step: null, label: 'Template', value: 'Kept from your project' }
        ] : [
            { step: 'area' as const, label: 'Area', value: area.trim() === '' ? 'From the papers alone' : <span className='line-clamp-2'>{area}</span> },
            { step: 'area' as const, label: 'Papers', value: countOf(seeds.length, 'seed paper', 'seed papers') },
            { step: 'template' as const, label: 'Template', value: template?.name ?? 'arXiv preprint' }
        ]),
        { step: 'compute', label: 'Machine', value: cluster?.name ?? 'Not chosen' },
        { step: 'compute', label: 'Limits', value: `${budget} USD on models, ${gpuHours} GPU hours` },
        { step: 'checks', label: 'Asks you', value: sentence(asks) }
    ];

    return (
        <div className='flex min-h-0 flex-1 flex-col'>
            <Bar>
                <Link to='/pipelines' className='text-[13px] text-muted hover:text-foreground'>Pipelines</Link>
                <ChevronRight className='size-3.5 text-faint' aria-hidden='true' />
                <h1 className='text-[13px] font-medium'>New pipeline</h1>
            </Bar>
            <form onSubmit={submit} className='min-h-0 flex-1 overflow-y-auto'>
                <div className='mx-auto flex min-h-full w-full max-w-[42rem] flex-col px-4 pb-8 pt-8 sm:px-6 lg:pt-14'>
                    <nav aria-label='Steps' className='flex flex-col gap-3'>
                        <ol className='flex gap-1'>
                            {steps.map((id, index) => (
                                <li key={id} className='flex-1'>
                                    <button
                                        type='button'
                                        disabled={index >= stepIndex}
                                        onClick={() => go(index)}
                                        aria-label={`${STEP[id].label}${index < stepIndex ? ', done' : index === stepIndex ? ', current' : ''}`}
                                        aria-current={index === stepIndex ? 'step' : undefined}
                                        className='group flex w-full flex-col gap-2 text-left disabled:cursor-default'
                                    >
                                        <span className={`h-1 w-full rounded-full transition-colors ${index <= stepIndex ? 'bg-foreground/70' : 'bg-foreground/[0.08]'} ${index < stepIndex ? 'group-hover:bg-foreground' : ''}`} />
                                        <span className={`hidden text-[12px] sm:block ${index === stepIndex ? 'font-medium text-foreground' : index < stepIndex ? 'text-muted group-hover:text-foreground' : 'text-faint'}`}>{STEP[id].label}</span>
                                    </button>
                                </li>
                            ))}
                        </ol>
                        <span className='text-[12px] text-muted tabular-nums sm:hidden'>Step {stepIndex + 1} of {steps.length}</span>
                    </nav>

                    <section key={step} aria-labelledby='step-title' className='animate-enter mt-10 flex flex-col gap-6'>
                        <header className='flex flex-col gap-1.5'>
                            <h2 id='step-title' className='text-[24px] font-semibold tracking-[-0.02em] text-foreground'>{STEP[step].title}</h2>
                            <p className='text-[14px] leading-[1.55] text-muted'>{STEP[step].note}</p>
                        </header>

                        {step === 'kind' ? (
                            <div className='flex flex-col gap-2'>
                                {KINDS.map((option) => <Choice key={option.id} name='kind' value={option.id} isChecked={kind === option.id} onSelect={() => chooseKind(option.id)} title={option.title} detail={option.detail} />)}
                            </div>
                        ) : null}

                        {step === 'area' ? (
                            <div className='flex flex-col gap-2'>
                                {chat === undefined ? null : (
                                    <div className='mb-2 flex flex-col gap-1.5 rounded-2xl bg-foreground/[0.04] p-4'>
                                        <span className='text-[12px] text-muted'>Starts from your conversation</span>
                                        <Link to={`/chats/${chat.id}`} className='w-fit text-[15px] font-semibold leading-snug text-foreground hover:underline'>{chat.title}</Link>
                                        <p className='text-[12.5px] leading-[1.5] text-muted'>The lead reads all {chat.turns.length} messages{sources.length === 0 ? '' : ` and the ${sources.length} sources it found`} before the fleet starts.{files.length === 0 ? '' : ` The ${files.length === 1 ? 'file you attached goes' : `${files.length} files you attached go`} into the workspace.`}</p>
                                    </div>
                                )}
                                <label htmlFor='area' className='text-[12.5px] text-muted'>The area and what you care about in it</label>
                                <textarea
                                    id='area'
                                    value={area}
                                    onChange={(event) => setArea(event.target.value)}
                                    rows={4}
                                    autoFocus
                                    placeholder='Structure identification in molecular dynamics at high temperature, where classifiers start confusing fcc and hcp…'
                                    className={`${FIELD} resize-none px-3 py-2 leading-[1.55]`}
                                />
                                <span className='mt-4 text-[12.5px] text-muted'>Papers that describe the area</span>
                                <SeedPapers seeds={seeds} onChange={setSeeds} />
                            </div>
                        ) : null}

                        {step === 'project' ? <ImportDrop picked={picked} onPick={setPicked} /> : null}

                        {step === 'template' ? (
                            <div className='grid gap-2 sm:grid-cols-2'>
                                {templates.map((entry) => (
                                    <Choice
                                        key={entry.id}
                                        name='template'
                                        value={entry.id}
                                        isChecked={templateId === entry.id}
                                        onSelect={setTemplateId}
                                        title={entry.name}
                                        detail={`${entry.venue} · ${entry.columns === 1 ? 'one column' : 'two columns'}`}
                                        aside={<img src={entry.previews[0]} alt='' className='h-16 w-auto shrink-0 rounded-[3px] shadow-[0_0_0_1px_var(--line)]' />}
                                    />
                                ))}
                            </div>
                        ) : null}

                        {step === 'compute' ? (
                            <div className='flex flex-col gap-2'>
                                {clusters.filter((entry) => entry.status !== 'offline').map((entry) => (
                                    <Choice
                                        key={entry.id}
                                        name='cluster'
                                        value={entry.id}
                                        isChecked={clusterId === entry.id}
                                        onSelect={setClusterId}
                                        title={entry.name}
                                        detail={`${entry.cores} cores · ${entry.memoryGb} GB · ${entry.gpus.map((gpu) => `${gpu.count}× ${gpu.model}`).join(', ')} · ${Math.round(entry.load * 100)}% busy`}
                                    />
                                ))}
                                <div className='mt-4 grid gap-3 sm:grid-cols-2'>
                                    <label className='flex flex-col gap-1.5 text-[12.5px] text-muted'>
                                        Spend on models, USD
                                        <input value={budget} onChange={(event) => setBudget(event.target.value)} inputMode='numeric' className={`${FIELD} h-9 px-3 tabular-nums`} />
                                    </label>
                                    <label className='flex flex-col gap-1.5 text-[12.5px] text-muted'>
                                        GPU hours
                                        <input value={gpuHours} onChange={(event) => setGpuHours(event.target.value)} inputMode='numeric' className={`${FIELD} h-9 px-3 tabular-nums`} />
                                    </label>
                                </div>
                                <p className='mt-2 text-[12.5px] leading-[1.5] text-muted'>The agents think and search through <span className='text-foreground'>{gateway.name}</span>. <Link to='/gateways' className='underline decoration-line underline-offset-2 hover:text-foreground'>Change the model for each role</Link></p>
                            </div>
                        ) : null}

                        {step === 'checks' ? (
                            <div className='flex flex-col gap-1'>
                                {isRevision ? null : <Toggle label='Before spending compute on a question' detail='You see the candidate questions and the novelty dossier, and approve one.' isOn={asksQuestion} onChange={setAsksQuestion} />}
                                <Toggle label='For every figure' detail='Otherwise only the figures the fleet is unsure of reach you.' isOn={asksFigures} onChange={setAsksFigures} />
                                <Toggle label='Before the paper is final' detail='Always on for papers that leave the workspace. You sign off on the claims, one by one.' isOn={asksDraft} onChange={setAsksDraft} />
                            </div>
                        ) : null}

                        {step === 'review' ? (
                            <div className='flex flex-col divide-y divide-line rounded-2xl border border-line'>
                                {summary.map(({ step: target, label, value }) => (
                                    <div key={label} className='flex items-start gap-3 px-4 py-2.5'>
                                        <div className='min-w-0 flex-1'><Row label={label}>{value}</Row></div>
                                        {target === null ? null : <button type='button' onClick={() => go(steps.indexOf(target))} className='mt-1.5 shrink-0 text-[12.5px] text-muted hover:text-foreground'>Change</button>}
                                    </div>
                                ))}
                            </div>
                        ) : null}
                    </section>

                    <div className='mt-auto flex items-center gap-3 pt-10'>
                        {stepIndex === 0 ? null : <button type='button' onClick={() => go(stepIndex - 1)} className='flex h-9 items-center rounded-full px-4 text-[13px] text-muted transition-colors hover:bg-hover hover:text-foreground'>Back</button>}
                        <span className='ms-auto text-[12.5px] text-faint'>{blocker ?? (isLast ? `About ${isRevision ? 7 : 14} agents. You can watch, message or pause any of them.` : '')}</span>
                        <button type='submit' disabled={blocker !== null} className='flex h-9 shrink-0 items-center rounded-full bg-foreground px-5 text-[13px] font-medium text-panel transition-opacity hover:opacity-90 disabled:opacity-40'>
                            {isLast ? 'Launch the fleet' : 'Continue'}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
};

export default NewPipelinePage;
