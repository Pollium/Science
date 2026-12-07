import Bar from '@/shared/components/Bar';
import Switch from '@/shared/components/Switch';
import Choice from '@/shared/components/Choice';
import ImportDrop, { Picked } from '@/modules/pipelines/components/ImportDrop';
import SeedPapers from '@/modules/pipelines/components/SeedPapers';
import TemplateTile from '@/modules/pipelines/components/TemplateTile';
import Toggle from '@/modules/pipelines/components/Toggle';
import { useProjectUpload } from '@/modules/pipelines/hooks/use-project-upload';
import { KIND_LABEL } from '@/modules/pipelines/utils/labels';
import { toastFailure } from '@/modules/pipelines/utils/copy';
import { briefOf, namingOf } from '@/modules/pipelines/utils/naming';
import { useChat } from '@/modules/chats/hooks/use-chats';
import { sourcesOf } from '@/modules/chats/utils/lead';
import { useMutation } from '@pollium/readable-react/query/useMutation';
import { useQuery } from '@pollium/readable-react/query/useQuery';
import { clusterRoutes } from '@science/contracts/clusters/routes';
import { gatewayRoutes } from '@science/contracts/gateways/routes';
import { PipelineKind } from '@science/contracts/pipelines/domain';
import { pipelineRoutes } from '@science/contracts/pipelines/routes';
import { templateRoutes } from '@science/contracts/templates/routes';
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
    { id: 'frontier', title: 'Research an open question', detail: 'Finds a question nobody has answered, proves it is open, answers it on your machines and writes the paper.' },
    { id: 'methods', title: 'Write a methods paper', detail: 'Reproduces the published methods, then builds a new one and benchmarks it against them on the same data.' },
    { id: 'revision', title: 'Improve a paper you wrote', detail: 'Questions the argument, the prose, the figures and the citations, and proposes each change as a diff.' }
];

const STEP: Record<StepId, StepCopy> = {
    kind: { label: 'Kind', title: 'What should the fleet do?', note: '' },
    area: { label: 'Area', title: 'Describe the area', note: 'Say it the way you would to a new student.' },
    project: { label: 'Paper', title: 'Bring your paper', note: '' },
    template: { label: 'Template', title: 'Choose a template', note: 'The writer follows its page limits and reference style.' },
    compute: { label: 'Compute', title: 'Where it runs', note: 'No agent can raise these limits, because the runner enforces them outside the container.' },
    checks: { label: 'Checks', title: 'When to ask you', note: 'The fleet pauses at these points and waits for you in Review.' },
    review: { label: 'Launch', title: 'Ready to launch', note: '' }
};

const SEED_EXAMPLE = ['10.1088/0965-0393/24/5/055007', '10.1103/PhysRevB.73.054104', '10.1073/pnas.1505788112'];
const FIELD = 'rounded-2xl bg-foreground/[0.04] text-[15px] text-foreground outline-none transition-shadow placeholder:text-faint focus:shadow-[inset_0_0_0_1.5px_var(--foreground)]';
const GROUP = 'flex flex-col overflow-hidden rounded-2xl bg-foreground/[0.04]';

interface Readiness{
    step: StepId;
    hasBrief: boolean;
    hasProject: boolean;
    isUploading: boolean;
    hasCluster: boolean;
    hasLimits: boolean;
    hasGateway: boolean;
}

const blockerOf = ({ step, hasBrief, hasProject, isUploading, hasCluster, hasLimits, hasGateway }: Readiness): string | null => {
    if(step === 'area' && !hasBrief) return 'Describe the area or add a paper first';
    if(step === 'project' && isUploading) return 'Wait for the project to finish uploading';
    if(step === 'project' && !hasProject) return 'Choose the project first';
    if(step === 'compute' && !hasCluster) return 'Connect a machine first';
    if(step === 'compute' && !hasLimits) return 'Write each limit as a number';
    if(step === 'review' && !hasGateway) return 'Add a gateway first';

    return null;
};

const THOUSAND = 1_000;

const isAmount = (text: string): boolean => text.trim() !== '' && Number.isFinite(Number(text)) && Number(text) > 0;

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
    const [area, setArea] = useState(briefOf(draft));
    const [seeds, setSeeds] = useState<string[]>(draft?.seeds ?? SEED_EXAMPLE);
    const [picked, setPicked] = useState<Picked | null>(null);
    const project = useProjectUpload();
    const [templateId, setTemplateId] = useState('arxiv');
    const [pickedClusterId, setClusterId] = useState<string | null>(null);
    const [budget, setBudget] = useState('400');
    const [thousandsOfTokens, setThousandsOfTokens] = useState('300');
    const [gpuHours, setGpuHours] = useState('300');
    const [isSpendCapped, setSpendCapped] = useState(true);
    const [isTokenCapped, setTokenCapped] = useState(false);
    const [isGpuCapped, setGpuCapped] = useState(true);
    const [asksQuestion, setAsksQuestion] = useState(true);
    const [asksFigures, setAsksFigures] = useState(false);
    const [asksDraft, setAsksDraft] = useState(true);
    const [isAutopilot, setAutopilot] = useState(false);
    const templates = useQuery(templateRoutes.list).data ?? [];
    const clusters = useQuery(clusterRoutes.list).data ?? [];
    const gateways = useQuery(gatewayRoutes.list).data ?? [];
    const create = useMutation(pipelineRoutes.create);
    const messages = chat?.turns.filter((turn) => turn.state === 'done') ?? [];
    const files = messages.flatMap((turn) => turn.files);
    const sources = chat === undefined ? [] : sourcesOf(chat);
    const gateway = gateways.find((entry) => entry.isDefault) ?? gateways[0];
    const online = clusters.filter((entry) => entry.status !== 'offline');
    const clusterId = pickedClusterId ?? online[0]?.id ?? null;
    const steps = stepsOf(kind);
    const step = steps[Math.min(stepIndex, steps.length - 1)] ?? 'kind';
    const isLast = step === 'review';
    const isRevision = kind === 'revision';
    const cluster = clusters.find((entry) => entry.id === clusterId);
    const template = templates.find((entry) => entry.id === templateId);
    const asks = [isRevision || isAutopilot ? null : asksQuestion ? 'before spending compute on a question' : null, isAutopilot ? null : asksFigures ? 'for every figure' : 'for figures it is unsure of', asksDraft ? 'before the paper is final' : null].filter((entry) => entry !== null);
    const blocker = blockerOf({ step, hasBrief: area.trim() !== '' || seeds.length > 0, hasProject: project.sending.state === 'ready', isUploading: project.sending.state === 'sending', hasCluster: cluster !== undefined, hasLimits: (!isSpendCapped || isAmount(budget)) && (!isTokenCapped || isAmount(thousandsOfTokens)) && (!isGpuCapped || isAmount(gpuHours)), hasGateway: gateway !== undefined });

    const go = (index: number) => setStepIndex(Math.max(0, Math.min(index, steps.length - 1)));

    const launch = async () => {
        if(cluster === undefined || gateway === undefined) return;
        try{
            const created = await create.run({ body: {
                kind,
                ...namingOf({ kind, brief: area, seeds, picked, draft }),
                seeds: isRevision ? [] : seeds,
                templateId: isRevision ? null : templateId,
                clusterId: cluster.id,
                gatewayId: gateway.id,
                limits: { tokens: isTokenCapped ? Number(thousandsOfTokens) * THOUSAND : null, spendUsd: isSpendCapped ? Number(budget) : null, gpuHours: isGpuCapped ? Number(gpuHours) : null },
                checks: { question: !isRevision && asksQuestion, everyFigure: asksFigures, draft: asksDraft },
                autopilot: isAutopilot,
                projectId: isRevision && project.sending.state === 'ready' ? project.sending.project.id : null,
                chatId: chat?.id ?? null
            } });
            void navigate(`/pipelines/${created.id}`);
        }catch(cause: unknown){
            toastFailure(cause);
        }
    };

    const submit = (event: FormEvent) => {
        event.preventDefault();
        if(blocker !== null) return;
        if(!isLast){
            go(stepIndex + 1);
            return;
        }
        void launch();
    };

    const pick = (next: Picked) => {
        setPicked(next);
        void project.send(next.name, next.files);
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
        { step: 'compute', label: 'Limits', value: sentence([isSpendCapped ? `${budget} USD on models` : 'no limit on models', isTokenCapped ? `${thousandsOfTokens} thousand tokens` : 'no limit on tokens', isGpuCapped ? `${gpuHours} GPU hours` : 'no limit on GPU hours']) },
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
                <div className='mx-auto flex min-h-full w-full max-w-[38rem] flex-col px-4 pb-10 pt-6 sm:px-6'>
                    <div className='flex h-8 items-center'>
                        {stepIndex === 0 ? null : <button type='button' onClick={() => go(stepIndex - 1)} className='-ms-3 flex h-8 items-center rounded-full px-3 text-[14px] text-muted transition-colors hover:bg-hover hover:text-foreground'>Back</button>}
                        <nav aria-label='Steps' className='ms-auto'>
                            <ol className='flex items-center gap-1.5'>
                                {steps.map((id, index) => (
                                    <li key={id} className='flex'>
                                        <button
                                            type='button'
                                            disabled={index >= stepIndex}
                                            onClick={() => go(index)}
                                            aria-label={`${STEP[id].label}${index < stepIndex ? ', done' : index === stepIndex ? ', current' : ''}`}
                                            aria-current={index === stepIndex ? 'step' : undefined}
                                            className={`h-1.5 rounded-full transition-all duration-300 disabled:cursor-default motion-reduce:transition-none ${index === stepIndex ? 'w-5 bg-foreground' : index < stepIndex ? 'w-1.5 bg-foreground/40 hover:bg-foreground' : 'w-1.5 bg-foreground/15'}`}
                                        />
                                    </li>
                                ))}
                            </ol>
                        </nav>
                    </div>

                    <section key={step} aria-labelledby='step-title' className='animate-enter mt-[8vh] flex flex-col gap-8'>
                        <header className='flex flex-col items-center gap-2 text-center'>
                            <h2 id='step-title' className='text-balance text-[30px] font-semibold leading-tight tracking-[-0.025em] text-foreground sm:text-[34px]'>{STEP[step].title}</h2>
                            {STEP[step].note === '' ? null : <p className='max-w-[28rem] text-balance text-[15px] leading-[1.5] text-muted'>{STEP[step].note}</p>}
                        </header>

                        {step === 'kind' ? (
                            <div className='flex flex-col gap-2.5'>
                                {KINDS.map((option) => <Choice key={option.id} name='kind' value={option.id} isChecked={kind === option.id} onSelect={() => chooseKind(option.id)} title={option.title} detail={option.detail} />)}
                            </div>
                        ) : null}

                        {step === 'area' ? (
                            <div className='flex flex-col gap-3'>
                                {chat === undefined ? null : (
                                    <div className='flex flex-col gap-1.5 rounded-2xl bg-foreground/[0.04] p-4'>
                                        <span className='text-[12.5px] text-muted'>Starts from your conversation</span>
                                        <Link to={`/chats/${chat.id}`} className='w-fit text-[15px] font-semibold leading-snug text-foreground hover:underline'>{chat.title}</Link>
                                        <p className='text-[13px] leading-[1.5] text-muted'>The orchestrator reads all {messages.length} messages{sources.length === 0 ? '' : ` and the ${sources.length} sources the lead found`} when the fleet starts.{files.length === 0 ? '' : ` It also reads the text of the ${files.length === 1 ? 'file you attached' : `${files.length} files you attached`}, shortened if long.`}</p>
                                    </div>
                                )}
                                <label htmlFor='area' className='sr-only'>The area and what you care about in it</label>
                                <textarea
                                    id='area'
                                    value={area}
                                    onChange={(event) => setArea(event.target.value)}
                                    rows={4}
                                    autoFocus
                                    placeholder='Structure identification in molecular dynamics at high temperature, where classifiers start confusing fcc and hcp…'
                                    className={`${FIELD} resize-none px-4 py-3 leading-[1.55]`}
                                />
                                <span className='mt-5 px-4 text-[13px] font-medium text-muted'>Papers</span>
                                <SeedPapers seeds={seeds} onChange={setSeeds} />
                            </div>
                        ) : null}

                        {step === 'project' ? <ImportDrop picked={picked} sending={project.sending} onPick={pick} /> : null}

                        {step === 'template' ? (
                            <div className='grid grid-cols-2 gap-2.5 sm:grid-cols-3'>
                                {templates.map((entry) => <TemplateTile key={entry.id} template={entry} isChecked={templateId === entry.id} onSelect={setTemplateId} />)}
                            </div>
                        ) : null}

                        {step === 'compute' ? (
                            <div className='flex flex-col gap-3'>
                                <div className='flex flex-col gap-2.5'>
                                    {online.map((entry) => (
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
                                </div>
                                <span className='mt-5 px-4 text-[13px] font-medium text-muted'>Limits</span>
                                <div className={`${GROUP} divide-y divide-line`}>
                                    {[
                                        { label: 'Spend on models', unit: 'USD', value: budget, onValue: setBudget, isCapped: isSpendCapped, onCap: setSpendCapped },
                                        { label: 'Tokens', unit: 'k', value: thousandsOfTokens, onValue: setThousandsOfTokens, isCapped: isTokenCapped, onCap: setTokenCapped },
                                        { label: 'GPU hours', unit: 'h', value: gpuHours, onValue: setGpuHours, isCapped: isGpuCapped, onCap: setGpuCapped }
                                    ].map((limit) => (
                                        <div key={limit.label} className='flex h-12 items-center gap-3 px-4 text-[15px] text-foreground'>
                                            <span className='flex-1'>{limit.label}</span>
                                            {limit.isCapped ? (
                                                <>
                                                    <input value={limit.value} onChange={(event) => limit.onValue(event.target.value)} inputMode='numeric' aria-label={`${limit.label}, ${limit.unit}`} className='w-20 bg-transparent text-right tabular-nums text-muted outline-none focus:text-foreground' />
                                                    <span className='w-8 text-muted'>{limit.unit}</span>
                                                </>
                                            ) : <span className='text-muted'>No limit</span>}
                                            <Switch isOn={limit.isCapped} label={`Limit ${limit.label.toLowerCase()}`} onChange={limit.onCap} />
                                        </div>
                                    ))}
                                </div>
                                <p className='px-4 text-[12.5px] leading-[1.5] text-muted'>{isSpendCapped && isGpuCapped ? '' : 'Without a limit the fleet runs until the work is done. You can pause it at any time. '}{gateway === undefined ? '' : `The agents think and search through ${gateway.name}. `}<Link to='/gateways' className='text-foreground hover:underline'>Models for each role</Link></p>
                            </div>
                        ) : null}

                        {step === 'checks' ? (
                            <div className={`${GROUP} divide-y divide-line px-4`}>
                                <Toggle label='Autopilot' detail='The fleet picks the question and settles figures, claims, limits and comments on the paper itself, so a run can go on without you. The paper is still yours to sign off.' isOn={isAutopilot} onChange={setAutopilot} />
                                {isRevision || isAutopilot ? null : <Toggle label='Before spending compute on a question' detail='You see the candidate questions and the novelty dossier, and approve one.' isOn={asksQuestion} onChange={setAsksQuestion} />}
                                {isAutopilot ? null : <Toggle label='For every figure' detail='Otherwise only the figures the fleet is unsure of reach you.' isOn={asksFigures} onChange={setAsksFigures} />}
                                <Toggle label='Before the paper is final' detail='Always on for papers that leave the workspace. You sign off on the claims, one by one.' isOn={asksDraft} onChange={setAsksDraft} />
                            </div>
                        ) : null}

                        {step === 'review' ? (
                            <div className={`${GROUP} divide-y divide-line`}>
                                {summary.map(({ step: target, label, value }) => (
                                    <div key={label} className='flex min-h-12 items-center gap-4 px-4 py-2.5 text-[14px]'>
                                        <span className='w-24 shrink-0 text-muted'>{label}</span>
                                        <span className='min-w-0 flex-1 text-foreground'>{value}</span>
                                        {target === null ? null : <button type='button' onClick={() => go(steps.indexOf(target))} className='shrink-0 text-[13px] text-muted transition-colors hover:text-foreground'>Change</button>}
                                    </div>
                                ))}
                            </div>
                        ) : null}
                    </section>

                    <div className='mt-auto flex flex-col items-center gap-3 pt-12'>
                        <button type='submit' disabled={blocker !== null || create.loading} className='flex h-12 min-w-[15rem] items-center justify-center rounded-full bg-foreground px-8 text-[15px] font-medium text-panel transition-opacity hover:opacity-90 disabled:opacity-35'>
                            {isLast ? 'Launch the fleet' : 'Continue'}
                        </button>
                        <span className='min-h-5 text-center text-[13px] text-muted'>{blocker ?? (isLast ? `About ${isRevision ? 7 : 14} agents. You can watch, message or pause any of them.` : '')}</span>
                    </div>
                </div>
            </form>
        </div>
    );
};

export default NewPipelinePage;
